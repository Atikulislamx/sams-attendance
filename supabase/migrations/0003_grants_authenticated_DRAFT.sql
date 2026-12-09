-- SAMS — 0003_grants_authenticated_DRAFT.sql
-- DRAFT ONLY — DO NOT RUN YET. NOT applied to any database.
-- Prepared 2026-12-09, Phase 2, security-first.
-- DO NOT apply without the owner's explicit approval, and only AFTER
-- the verify_0001_readonly.sql results have been reviewed.
--
-- Problem this closes (found 2026-12-09):
--   Migration 0001 created all 12 tables and enabled RLS, but contains
--   NO GRANT statements. Tables created by raw SQL in the Supabase SQL
--   Editor do NOT get the default grants that dashboard-created tables
--   get. Result, verified live: every table returns 401 / 42501
--   "permission denied for table ... Grant SELECT ON public.<table> TO
--   anon" to the anon role, and authenticated users would hit the same
--   privilege error even once the 0002 RLS policies exist. RLS policies
--   gate ROWS; GRANTs gate the TABLE itself. Both are needed.
--
-- Design — cross-checked against 0002_rls_policies_DRAFT.sql:
--   * GRANT SELECT to `authenticated` ONLY for tables that have at
--     least one SELECT policy for `authenticated` in 0002. A grant
--     without a policy still returns no rows (RLS denies); a policy
--     without a grant returns 42501. The two must match, and they do
--     here — see the table-by-table list below.
--   * NO INSERT / UPDATE / DELETE grants to `anon` or `authenticated`
--     on ANY table. All writes go through server actions with the
--     service-role key, which bypasses RLS by design. This is enforced
--     below with explicit REVOKEs, so a future default cannot silently
--     open a write path.
--   * NO grants to `anon` on any private table. Unauthenticated
--     visitors need no table access at all (Auth sign-in uses the Auth
--     API, not these tables).
--   * qr_tokens: NO grant and NO policy. Token hashes are server-only.
--     Any authenticated SELECT on qr_tokens is denied twice: no grant
--     and no policy.
--   * service_role: NOT touched. Supabase gives the service role full
--     access by default; do not grant or revoke it here.
--   * Helper functions from 0002 (is_admin, is_super_admin,
--     is_teacher, current_student_id, current_teacher_id,
--     teacher_teaches_subject) are SECURITY DEFINER. They need EXECUTE
--     for `authenticated` so RLS policies that call them can run.
--
-- Table-by-table grant / policy match (0002 policy names in brackets):
--   students            SELECT authenticated  [students_read_own (0001),
--                        students_select_admin, students_select_teacher]
--   admins              SELECT authenticated  [admins_select_own_or_super]
--   teachers            SELECT authenticated  [teachers_select_own_or_admin]
--   subjects            SELECT authenticated  [subjects_select_authenticated]
--   student_enrollments SELECT authenticated  [enrollments_select_admin,
--                        enrollments_select_own, enrollments_select_teacher]
--   class_sessions      SELECT authenticated  [sessions_select_admin,
--                        sessions_select_teacher, sessions_select_student]
--   attendance_records  SELECT authenticated  [attendance_select_admin,
--                        attendance_select_own, attendance_select_teacher]
--   device_registrations SELECT authenticated [devices_select_admin,
--                        devices_select_own]
--   location_zones      SELECT authenticated  [zones_select_active]
--   qr_tokens           NO GRANT, NO POLICY   [server-only]
--   audit_logs          SELECT authenticated  [audit_select_admin]
--   system_settings     SELECT authenticated  [settings_select_authenticated]
--
-- Known limits / things to verify before applying:
--   * This draft has NOT been syntax-checked against a live Postgres /
--     Supabase DB yet. Test it on the live project only after the
--     owner's approval, and re-run verify_0001_readonly.sql afterwards:
--     its section 6 (role_table_grants) should then show SELECT for
--     `authenticated` on the 11 tables above, and nothing for `anon`.
--   * If a future table is added, it needs BOTH a grant here (or a
--     follow-up migration) AND a policy in 0002, or it will be
--     unreachable (no grant) or wide open at table level (grant
--     without policy — still gated row-by-row by RLS, but review it).
--   * REVOKEs below are idempotent and safe to re-run.

-- ------------------------------------------------------------------
-- 1. Remove any direct write access for client roles on all tables.
--    Server writes use the service role, never these roles.
-- ------------------------------------------------------------------
revoke insert, update, delete on all tables in schema public from anon, authenticated;
revoke insert, update, delete on public.qr_tokens from anon, authenticated;

-- ------------------------------------------------------------------
-- 2. SELECT for authenticated, only where a 0002 policy exists.
-- ------------------------------------------------------------------
grant usage on schema public to authenticated;

grant select on public.students to authenticated;
grant select on public.admins to authenticated;
grant select on public.teachers to authenticated;
grant select on public.subjects to authenticated;
grant select on public.student_enrollments to authenticated;
grant select on public.class_sessions to authenticated;
grant select on public.attendance_records to authenticated;
grant select on public.device_registrations to authenticated;
grant select on public.location_zones to authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.system_settings to authenticated;

-- ------------------------------------------------------------------
-- 3. qr_tokens: explicitly no access for client roles.
-- ------------------------------------------------------------------
revoke select, insert, update, delete on public.qr_tokens from anon, authenticated;

-- ------------------------------------------------------------------
-- 4. EXECUTE on the 0002 SECURITY DEFINER helper functions, so RLS
--    policies that call them can run for authenticated users.
--    (If 0002 has not been applied yet, these GRANTs will fail because
--    the functions do not exist — apply 0002 first, then this file.)
-- ------------------------------------------------------------------
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.current_student_id() to authenticated;
grant execute on function public.current_teacher_id() to authenticated;
grant execute on function public.teacher_teaches_subject(uuid) to authenticated;

-- ------------------------------------------------------------------
-- Verification (run after applying; read-only):
--   select grantee, table_name, privilege_type
--   from information_schema.role_table_grants
--   where table_schema = 'public'
--     and grantee in ('anon', 'authenticated')
--   order by table_name, grantee, privilege_type;
-- Expected: SELECT for `authenticated` on the 11 tables in section 2,
-- no rows at all for `anon`, no INSERT/UPDATE/DELETE for either role,
-- and no grant rows for qr_tokens.
-- ------------------------------------------------------------------
