# SAMS — Phase 2 status (security-first, local only)

Date: 2026-12-09. User approved Phase 2 on 2026-12-09, and approved
re-clone + copy/build/push on 2026-12-09 13:42 Asia/Dhaka.
Scope: SAMS repository only (`Atikulislamx/sams-attendance`).
No database change was applied in Phase 2. No Vercel deployment.
Local clone was re-cloned cleanly from remote 16553de; the old
a1a9c9e clone is kept as backup at
~/workspace/sams/sams-attendance-old-a1a9c9e/.

Build fixes during copy-in (2026-12-09): admin subject/session forms
moved to client wrappers SubjectForm.tsx / SessionForm.tsx using
useActionState (the 2-arg server actions cannot be used directly as
<form action>), and CookieOptions typing added in
src/lib/supabase/server.ts and src/middleware.ts. After those fixes:
npm run build PASSED (Next.js 15.5.29, 5 routes, / /login /admin
/student /_not-found) and npm run typecheck PASSED (tsc --noEmit).

## Completed

- Phase 2 code authored locally in `~/workspace/sams/phase2-staging/`
  (staging copy, to be copied into the repo after explicit go-ahead —
  see Blocked below):
  - `src/lib/supabase/env.ts` — env access, missing-env is a displayable
    state, service-role key never imported by client code.
  - `src/lib/supabase/server.ts` — anon (RLS-respecting) and service-role
    (server-only) clients; either returns null when its env is missing.
  - `src/lib/supabase/client.ts` — browser client, anon key only.
  - `src/lib/supabase/auth.ts` — roll number → `roll@sams.local` login
    id, server-side role resolution (admin → teacher → student).
  - `src/lib/attendance.ts` — attendance % from completed sessions only;
    cancelled sessions excluded; Late / Excused follow `system_settings`;
    Asia/Dhaka formatting.
  - `src/middleware.ts` — session refresh; redirects unauthenticated
    visitors from `/admin` and `/student` to `/login`. UX gate only —
    pages and server actions re-check role server-side.
  - `src/app/login/` — real login page + server action
    (`signInWithRoll`), generic error on failure, redirect to `/admin`
    or `/student` by role, unlinked-account check with sign-out.
  - `src/app/admin/actions.ts` — `createStudent` (creates the Auth
    account first, then the profile row, rolls back the Auth account on
    failure), `importStudents` (re-validates, duplicate-roll abort),
    `createSubject`, `createSession` (unlimited classes per day).
    Every action re-checks admin role and writes an audit log.
  - `src/app/admin/page.tsx` — Overview stats, Students (add + CSV
    import preview), Teachers, Subjects, Class Schedule, Location
    Settings (read-only list), Attendance Records, Device Management,
    Audit Logs, System Settings. Live data only; empty states when
    unconfigured; load errors surfaced, never hidden.
  - `src/app/student/page.tsx` — own profile, today’s schedule,
    subject-wise and overall percentages, own history only.
  - `src/components/AddStudentForm.tsx`, `CsvImportPreview.tsx`
    (preview first, server re-validates, profile-only import — no login
    created by CSV), `SignOutButton.tsx`.
- GRANT migration draft prepared:
  `supabase/migrations/0003_grants_authenticated_DRAFT.sql` — SELECT to
  `authenticated` for the 11 tables that have a SELECT policy in 0002,
  no write grants to `anon`/`authenticated` anywhere, no grants to
  `anon`, no grant/policy for `qr_tokens`, EXECUTE on the six 0002
  helper functions. Cross-checked policy-by-policy against 0002.
- Phase 1 review inputs re-read: 0001 schema, 0002 RLS draft,
  `verify_0001_readonly.sql`, ARCHITECTURE / SECURITY / DATABASE /
  DEPLOYMENT docs.

## Tested

- Supabase Auth health (earlier, via the anon-key connector): 200,
  GoTrue v2.199.0.
- Live REST check 2026-12-09: all 12 tables exist (404 → 401 after
  0001), but return 42501 permission denied — this is what 0003 fixes.
- **Tested 2026-12-09 after re-clone:** `npm run build` PASSED,
  `npm run typecheck` PASSED (see header).
- **Not tested yet:** login against the live project, admin/student
  dashboards against live data, 0002 syntax, 0003 syntax, CSV import
  end-to-end. Nothing in this file claims a test that was not run.

## Pending

- Owner’s `verify_0001_readonly.sql` results (columns, constraints,
  indexes, policies, grants, seeded settings). Do not propose DB
  changes until those results are reviewed.
- Approval to apply 0002 (RLS policies + single-Super-Admin trigger)
  and then 0003 (grants), in that order — 0003’s EXECUTE grants fail
  if 0002’s functions do not exist yet.
- Service-role key setup for local testing (secure vault only, never
  in chat or in the repo). Without it, admin writes and role lookups
  return a setup-needed state by design.
- Super Admin Auth account creation (Phase 3 setup flow) — exactly one
  Super Admin, enforced by the 0002 trigger once applied.
- Rate limiting on login / attendance endpoints.
- QR / location / device attendance engine (Phase 4).
- PDF / CSV reports (Phase 5).
- The 11 Phase 6 test cases (valid/invalid login, duplicate
  attendance, unregistered device, out-of-zone location, expired QR,
  cancelled class, variable daily class counts, PDF accuracy,
  unauthorised teacher access, student data isolation).
- Zone editing in the Admin dashboard (read-only list in Phase 2).

## Deployed

- Nothing deployed. No Vercel deployment, no production database
  change, no GitHub push in this Phase 2 task.
