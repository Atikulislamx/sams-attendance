# SAMS — Database design (Phase 1)

## Database
PostgreSQL via Supabase. Schema lives in
`supabase/migrations/0001_initial_schema.sql`. **It has NOT been applied
to any live database yet** — there is no Supabase project at Phase 1.
Apply it in Phase 3, after the project is created.

## Tables (12)
1. `students` — roll number (unique), full name, academic session,
   department, optional email, active flag. Passwords live in Supabase
   Auth, never as a plain column.
2. `admins` — Super Admin / admin accounts, linked to Supabase Auth.
3. `teachers` — teacher accounts, with configurable permissions.
4. `subjects` — subject code (unique), name, department.
5. `student_enrollments` — which students take which subjects;
   unique (student_id, subject_id).
6. `class_sessions` — date, subject, teacher, start/end time, attendance
   open/close time, location policy (campus | classroom | either),
   status (scheduled | active | completed | cancelled). Any number of
   sessions per day — no daily limit in the schema.
7. `attendance_records` — student, session, status
   (present | late | absent | excused), marked time, GPS lat/lng/accuracy,
   device, method. **UNIQUE(student_id, session_id)** — a student cannot
   be marked twice for one session.
8. `device_registrations` — per-student registered device, token hash
   (raw token never stored), status (active | pending | revoked), history.
9. `location_zones` — campus and classroom zones: latitude, longitude,
   radius in metres, active flag. Coordinates are configured by the owner
   in the Admin Dashboard — never hardcoded.
10. `qr_tokens` — session-bound tokens, token hash only (raw token never
    stored), expiry time, used flag.
11. `audit_logs` — who did what, when, to what, and why (corrections need
    a mandatory reason). Timestamps in UTC; displayed in Asia/Dhaka.
12. `system_settings` — key/value settings, e.g. GPS accuracy threshold,
    QR token lifetime, late/excused policy, attendance rules.

## Rules
- Primary keys: UUIDs (`gen_random_uuid()`).
- Foreign keys with sensible `ON DELETE` behaviour (restrict where losing
  history would be wrong; cascade only for token/enrollment rows).
- Indexes on roll number, session date/status, attendance lookups,
  device and token lookups, audit logs.
- `updated_at` maintained by a trigger.
- RLS enabled on every table. The migration includes basic policies for
  the service role and authenticated users; fine-grained per-role
  policies are completed in Phase 3 alongside the auth wiring, and must
  be tested before production.
- Attendance % = Present / Total Held Classes × 100. Cancelled sessions
  are excluded from the denominator. Late/Excused handling follows the
  policy in `system_settings`.

## No demo data
The migration creates structure only. No college name, no coordinates,
no students, no demo attendance records. Real data is added by the
Super Admin (CSV import, Phase 2/3) or by real attendance submissions.
