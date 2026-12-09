-- SAMS — 0002_rls_policies_DRAFT.sql
-- DRAFT ONLY — DO NOT RUN YET. NOT applied to any database.
-- Prepared 2026-12-09 as Phase 2/3 groundwork, to be reviewed and tested
-- in Phase 3 alongside the auth wiring, and applied only AFTER
-- migration 0001 has been applied successfully.
--
-- What it closes (from the Phase 1 review of 0001_initial_schema.sql):
--   1. 0001 enabled RLS on all 12 tables but created only ONE policy
--      ("students_read_own"). Per-role policies were explicitly deferred.
--   2. Exactly-one-Super-Admin was not enforced in the schema; it was
--      left to setup code. This draft adds a database trigger for it.
--
-- Design (matches the Phase 1 / Phase 0 decisions in the schema):
--   * Authenticated users get NO write access through RLS anywhere.
--     All writes go through server actions with the service role, which
--     bypasses RLS by design. That is why the service-role key must
--     never reach the browser.
--   * qr_tokens gets NO policy at all: token hashes are server-only.
--   * audit_logs is readable by admins only; inserts are server-only.
--   * Helper functions are SECURITY DEFINER so they can check the
--     admins/teachers/students tables without RLS recursion.
--
-- Known limits of this draft (check before applying):
--   * Not yet syntax-checked against a live Postgres / Supabase DB.
--   * Teacher access is tied to class_sessions they teach. If teachers
--     later need subject access without a session, widen the teacher
--     subject check to a teacher-subject assignment table instead.
--   * A student can read sessions for subjects they are enrolled in,
--     even before a session is active; the QR/location/time checks
--     still happen server-side at marking time.

-- ------------------------------------------------------------------
-- Helper functions
-- ------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where auth_user_id = auth.uid() and is_active
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where auth_user_id = auth.uid()
      and role = 'super_admin'
      and is_active
  );
$$;

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.teachers
    where auth_user_id = auth.uid() and is_active
  );
$$;

create or replace function public.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.students
  where auth_user_id = auth.uid()
  limit 1;
$$;

create or replace function public.current_teacher_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.teachers
  where auth_user_id = auth.uid()
  limit 1;
$$;

-- True when the signed-in teacher teaches at least one session of
-- the given subject.
create or replace function public.teacher_teaches_subject(p_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.class_sessions
    where subject_id = p_subject_id
      and teacher_id = public.current_teacher_id()
  );
$$;

-- ------------------------------------------------------------------
-- 1. students — own row (already in 0001), plus admin / teacher reads
-- ------------------------------------------------------------------
create policy "students_select_admin"
  on public.students for select
  to authenticated
  using (public.is_admin());

create policy "students_select_teacher"
  on public.students for select
  to authenticated
  using (
    exists (
      select 1
      from public.student_enrollments e
      join public.class_sessions s on s.subject_id = e.subject_id
      where e.student_id = students.id
        and s.teacher_id = public.current_teacher_id()
    )
  );
-- No insert/update/delete policy: writes are service-role only.

-- ------------------------------------------------------------------
-- 2. admins — own row, or Super Admin reads all
-- ------------------------------------------------------------------
create policy "admins_select_own_or_super"
  on public.admins for select
  to authenticated
  using (
    auth_user_id = auth.uid()
    or public.is_super_admin()
  );
-- No write policy: admin accounts are created by the server setup flow.

-- ------------------------------------------------------------------
-- 3. teachers — own row, or admin reads all
-- ------------------------------------------------------------------
create policy "teachers_select_own_or_admin"
  on public.teachers for select
  to authenticated
  using (
    auth_user_id = auth.uid()
    or public.is_admin()
  );
-- No write policy: writes are service-role only.

-- ------------------------------------------------------------------
-- 4. subjects — every signed-in user may read; writes are admin-only
--    via the server, so no write policy here.
-- ------------------------------------------------------------------
create policy "subjects_select_authenticated"
  on public.subjects for select
  to authenticated
  using (true);

-- ------------------------------------------------------------------
-- 5. student_enrollments — student reads own, teacher reads the
--    enrolments for subjects they teach, admin reads all.
-- ------------------------------------------------------------------
create policy "enrollments_select_admin"
  on public.student_enrollments for select
  to authenticated
  using (public.is_admin());

create policy "enrollments_select_own"
  on public.student_enrollments for select
  to authenticated
  using (student_id = public.current_student_id());

create policy "enrollments_select_teacher"
  on public.student_enrollments for select
  to authenticated
  using (public.teacher_teaches_subject(subject_id));

-- ------------------------------------------------------------------
-- 6. class_sessions — admin all; teacher assigned sessions; student
--    sessions for enrolled subjects.
-- ------------------------------------------------------------------
create policy "sessions_select_admin"
  on public.class_sessions for select
  to authenticated
  using (public.is_admin());

create policy "sessions_select_teacher"
  on public.class_sessions for select
  to authenticated
  using (teacher_id = public.current_teacher_id());

create policy "sessions_select_student"
  on public.class_sessions for select
  to authenticated
  using (
    exists (
      select 1 from public.student_enrollments e
      where e.student_id = public.current_student_id()
        and e.subject_id = class_sessions.subject_id
    )
  );

-- ------------------------------------------------------------------
-- 7. attendance_records — admin all; student own; teacher records
--    for sessions they teach. No write policy: marking goes through
--    the server (QR / location / device checks), service-role only.
-- ------------------------------------------------------------------
create policy "attendance_select_admin"
  on public.attendance_records for select
  to authenticated
  using (public.is_admin());

create policy "attendance_select_own"
  on public.attendance_records for select
  to authenticated
  using (student_id = public.current_student_id());

create policy "attendance_select_teacher"
  on public.attendance_records for select
  to authenticated
  using (
    exists (
      select 1 from public.class_sessions s
      where s.id = attendance_records.session_id
        and s.teacher_id = public.current_teacher_id()
    )
  );

-- ------------------------------------------------------------------
-- 8. device_registrations — student reads own devices, admin all.
--    Binding / revocation goes through the server, so no write policy.
-- ------------------------------------------------------------------
create policy "devices_select_admin"
  on public.device_registrations for select
  to authenticated
  using (public.is_admin());

create policy "devices_select_own"
  on public.device_registrations for select
  to authenticated
  using (student_id = public.current_student_id());

-- ------------------------------------------------------------------
-- 9. location_zones — every signed-in user may read ACTIVE zones
--    (needed for the client-side location display); writes are
--    admin-only via the server.
-- ------------------------------------------------------------------
create policy "zones_select_active"
  on public.location_zones for select
  to authenticated
  using (is_active);

-- ------------------------------------------------------------------
-- 10. qr_tokens — deliberately NO policy. Token hashes are
--     server-only. Any authenticated access attempt is denied by RLS.
-- ------------------------------------------------------------------

-- ------------------------------------------------------------------
-- 11. audit_logs — admins read only; inserts are server-only.
-- ------------------------------------------------------------------
create policy "audit_select_admin"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------------
-- 12. system_settings — every signed-in user may read (GPS threshold,
--     QR lifetime, late/excused policy); writes are admin-only via
--     the server.
-- ------------------------------------------------------------------
create policy "settings_select_authenticated"
  on public.system_settings for select
  to authenticated
  using (true);

-- ------------------------------------------------------------------
-- Exactly one Super Admin — database enforcement.
-- Blocks a second super_admin, and blocks demoting or deleting the
-- only Super Admin. Other admin accounts (role = 'admin') are
-- unaffected, and there is no limit on their number.
-- ------------------------------------------------------------------
create or replace function public.enforce_single_super_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.role = 'super_admin') then
    if exists (
      select 1 from public.admins
      where role = 'super_admin'
        and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) then
      raise exception 'Only one Super Admin is allowed';
    end if;
  end if;

  if tg_op = 'UPDATE'
    and old.role = 'super_admin'
    and new.role <> 'super_admin'
  then
    if not exists (
      select 1 from public.admins
      where role = 'super_admin' and id <> old.id
    ) then
      raise exception 'Cannot demote the only Super Admin';
    end if;
  end if;

  if tg_op = 'DELETE' and old.role = 'super_admin' then
    if not exists (
      select 1 from public.admins
      where role = 'super_admin' and id <> old.id
    ) then
      raise exception 'Cannot delete the only Super Admin';
    end if;
    return old;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_single_super_admin on public.admins;
create trigger trg_single_super_admin
  before insert or update or delete on public.admins
  for each row execute function public.enforce_single_super_admin();
