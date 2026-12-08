# SAMS — Security design (Phase 1)

## Principles
- **Never trust the client.** Every attendance decision is re-checked on the
  server. Frontend role checks are UI only, never a security boundary.
- **Server-side authorization** on all admin endpoints, plus Row Level
  Security (RLS) on all sensitive tables.
- **No secrets in the repo.** `.env` files are git-ignored. `.env.example`
  has placeholders only. The Supabase service-role key is server-only.
- **No plain-text passwords** anywhere. Auth is via Supabase Auth.
- **Asia/Dhaka** for all academic date/time displays; timestamps stored in
  UTC and converted for presentation.
- **Audit logs** for: student creation/updates, device changes, attendance
  corrections, session creation/cancellation, teacher permission changes,
  report generation.

## Honest limitations (do not over-claim)
- **Device binding is not perfect.** A browser PWA cannot guarantee an
  immutable physical device identity — browser storage can be cleared and
  device characteristics can change. Mitigation: cryptographically secure
  registration tokens, server-side validation, admin approval for device
  changes, device history. Passkeys/WebAuthn are evaluated in Phase 4.
  Never claim perfect device identification, and never rely solely on
  browser fingerprinting.
- **GPS spoofing cannot be fully prevented** by ordinary browser GPS.
  Mitigation: server-side distance + accuracy checks, configurable
  accuracy thresholds and radii, suspicious-coordinate / impossible-travel
  logging, short QR token expiry, device binding, audit logs.
- **QR sharing is a risk, not fully preventable.** Mitigation: short-lived,
  rotating, session-bound tokens; device + location + time-window checks;
  duplicate prevention at database level.
- **No biometrics / facial recognition.** Not implemented, by design.

## Roles
- **Super Admin (exactly one owner account):** full dashboard, students,
  teachers, classes, location zones, sessions, corrections (with mandatory
  reason), PDF reports, devices, audit logs, settings. Credentials are
  never shared with teachers.
- **Teacher (optional, configurable):** view assigned class attendance and
  authorized reports only. Cannot change Super Admin credentials, access
  database admin, change global security settings, modify other teachers'
  permissions, or delete attendance history.
- **Student:** own profile, schedule, attendance submission, own history
  and percentages only. Never another student's records.

## Key database rule
One attendance per student per session, enforced by
`UNIQUE(student_id, session_id)` on `attendance_records`, plus a
server-side duplicate check before insert.

## Rate limiting
Login and attendance endpoints get rate limiting where practical
(Phase 3/4). Attendance requires an active internet connection — no
offline attendance is silently accepted. Private records and auth
secrets are never cached in a public cache.
