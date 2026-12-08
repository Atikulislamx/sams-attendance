-- SAMS — 0001_initial_schema.sql (Phase 1)
-- PostgreSQL / Supabase. NOT yet applied to any live database:
-- there is no Supabase project at Phase 1. Apply in Phase 3 via the
-- Supabase SQL Editor or Supabase CLI, then verify RLS and policies.
-- No demo data, no college name, no hardcoded coordinates.

-- Extensions
create extension if not exists "pgcrypto";

-- Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------------
-- 1. students
-- Passwords live in Supabase Auth, never as a plain column here.
-- ------------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  roll_no text not null unique,
  full_name text not null,
  academic_session text not null,
  department text not null,
  email text,
  auth_user_id uuid unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_students_roll_no on public.students (roll_no);
create index idx_students_session on public.students (academic_session, department);
create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 2. admins (Super Admin + any extra admin accounts; exactly one
--    Super Admin owner account is created at setup in Phase 3)
-- ------------------------------------------------------------------
create table public.admins (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique,
  full_name text not null,
  role text not null default 'super_admin'
    check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_admins_updated_at
  before update on public.admins
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 3. teachers
-- ------------------------------------------------------------------
create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  full_name text not null,
  email text,
  department text,
  -- Configurable permissions, stored as JSON, e.g.
  -- {"view_assigned_attendance": true, "view_reports": true}
  permissions jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_teachers_updated_at
  before update on public.teachers
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 4. subjects
-- ------------------------------------------------------------------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  department text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_subjects_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 5. student_enrollments
-- ------------------------------------------------------------------
create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  academic_session text not null,
  created_at timestamptz not null default now(),
  unique (student_id, subject_id)
);
create index idx_enrollments_student on public.student_enrollments (student_id);
create index idx_enrollments_subject on public.student_enrollments (subject_id);

-- ------------------------------------------------------------------
-- 6. class_sessions — any number per day; no daily limit in schema
-- ------------------------------------------------------------------
create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete restrict,
  teacher_id uuid references public.teachers (id) on delete set null,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  attend_open_at timestamptz not null,
  attend_close_at timestamptz not null,
  location_policy text not null default 'either'
    check (location_policy in ('campus', 'classroom', 'either')),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'active', 'completed', 'cancelled')),
  created_by uuid references public.admins (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (attend_close_at > attend_open_at)
);
create index idx_sessions_date_status on public.class_sessions (session_date, status);
create index idx_sessions_subject on public.class_sessions (subject_id, session_date);
create trigger trg_sessions_updated_at
  before update on public.class_sessions
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 7. attendance_records — UNIQUE(student_id, session_id) is the
--    critical duplicate-prevention rule.
-- ------------------------------------------------------------------
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  session_id uuid not null references public.class_sessions (id) on delete restrict,
  status text not null default 'present'
    check (status in ('present', 'late', 'absent', 'excused')),
  marked_at timestamptz not null default now(),
  latitude double precision,
  longitude double precision,
  accuracy_m double precision,
  device_id uuid,
  method text not null default 'qr' check (method in ('qr', 'manual', 'correction')),
  correction_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, session_id)
);
create index idx_attendance_student on public.attendance_records (student_id, created_at);
create index idx_attendance_session on public.attendance_records (session_id, status);
create trigger trg_attendance_updated_at
  before update on public.attendance_records
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 8. device_registrations — raw token never stored, only its hash
-- ------------------------------------------------------------------
create table public.device_registrations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  device_token_hash text not null unique,
  device_label text,
  status text not null default 'active'
    check (status in ('active', 'pending', 'revoked')),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_devices_student on public.device_registrations (student_id, status);
create trigger trg_devices_updated_at
  before update on public.device_registrations
  for each row execute function public.set_updated_at();

-- Add the device FK now that both tables exist (avoids a forward reference).
alter table public.attendance_records
  add constraint fk_attendance_device
  foreign key (device_id) references public.device_registrations (id)
  on delete set null;

-- ------------------------------------------------------------------
-- 9. location_zones — campus + classroom, configured by the owner
--    in the Admin Dashboard. Coordinates are NEVER hardcoded here.
-- ------------------------------------------------------------------
create table public.location_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  zone_type text not null check (zone_type in ('campus', 'classroom')),
  latitude double precision not null,
  longitude double precision not null,
  radius_m integer not null check (radius_m > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (latitude between -90 and 90),
  check (longitude between -180 and 180)
);
create trigger trg_zones_updated_at
  before update on public.location_zones
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------
-- 10. qr_tokens — raw token never stored, only its hash
-- ------------------------------------------------------------------
create table public.qr_tokens (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.class_sessions (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_qr_tokens_session on public.qr_tokens (session_id, expires_at);

-- ------------------------------------------------------------------
-- 11. audit_logs — timestamps in UTC; display in Asia/Dhaka
-- ------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_role text check (actor_role in ('super_admin', 'admin', 'teacher', 'student', 'system')),
  action text not null,
  target_type text,
  target_id uuid,
  reason text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index idx_audit_actor on public.audit_logs (actor_id, created_at);
create index idx_audit_action on public.audit_logs (action, created_at);

-- ------------------------------------------------------------------
-- 12. system_settings — key/value, e.g. GPS threshold, QR lifetime,
--     late/excused policy
-- ------------------------------------------------------------------
create table public.system_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);
insert into public.system_settings (key, value, description) values
  ('gps_accuracy_threshold_m', '50'::jsonb, 'Max GPS accuracy in metres accepted for attendance.'),
  ('qr_token_lifetime_seconds', '120'::jsonb, 'How long a QR token stays valid.'),
  ('late_policy', '"late_counts_as_present"'::jsonb, 'How Late is counted. Change only by department policy.'),
  ('excused_policy', '"excused_excluded_from_denominator"'::jsonb, 'How Excused is counted. Change only by department policy.')
on conflict (key) do nothing;

-- ------------------------------------------------------------------
-- Row Level Security — enabled on every table.
-- Basic policies below let the service role (server-side only) work
-- and let authenticated users read their own student row. Fine-grained
-- per-role policies (teacher assigned subjects, student isolation,
-- admin-only writes) are completed and tested in Phase 3 alongside
-- the auth wiring. RLS alone is not the whole security model:
-- server actions re-check every role and every rule.
-- ------------------------------------------------------------------
alter table public.students enable row level security;
alter table public.admins enable row level security;
alter table public.teachers enable row level security;
alter table public.subjects enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.class_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.device_registrations enable row level security;
alter table public.location_zones enable row level security;
alter table public.qr_tokens enable row level security;
alter table public.audit_logs enable row level security;
alter table public.system_settings enable row level security;

-- Authenticated users may read their own student row (matched by
-- auth_user_id = auth.uid()). All writes go through the server with
-- the service role, which bypasses RLS by design — that is why the
-- service-role key must never reach the browser.
create policy "students_read_own"
  on public.students for select
  to authenticated
  using (auth_user_id = auth.uid());
