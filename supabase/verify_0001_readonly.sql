-- SAMS — verify_0001_readonly.sql
-- READ-ONLY. Run in Supabase SQL Editor. Changes nothing.
-- Paste the results back to Muse.
-- 1. Tables + RLS
select table_name, row_security as rls_enabled
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
order by table_name;
-- 2. Columns for the critical tables
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('students','admins','teachers','subjects','student_enrollments','class_sessions','attendance_records','device_registrations','location_zones','qr_tokens','audit_logs','system_settings')
order by table_name, ordinal_position;
-- 3. Unique + check + FK constraints
select conrelid::regclass as table_name, conname, contype
from pg_constraint
where connamespace = 'public'::regnamespace
order by table_name, conname;
-- 4. Indexes
select schemaname, tablename, indexname
from pg_indexes
where schemaname = 'public'
order by tablename, indexname;
-- 5. RLS policies
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
-- 6. Grants (critical: anon/authenticated need SELECT for the app to read)
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon','authenticated','service_role')
order by table_name, grantee, privilege_type;
-- 7. Seeded system_settings
select key, value from public.system_settings order by key;
