# SAMS — Architecture (Phase 1)

## Overview
Smart Attendance Management System (SAMS) is a zero-budget, location-based,
device-bound academic attendance Progressive Web App (PWA) for a college
department in Bangladesh, initially serving about 100–150 students.

## Stack (chosen in Phase 0)
- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS
- **Backend:** Next.js Server Actions / Route Handlers (server-side only) +
  Supabase PostgreSQL
- **Auth:** Supabase Auth (roll number + password in the UI, mapped to a
  private login id internally — never a real email address)
- **Database security:** Supabase Row Level Security (RLS) on all sensitive
  tables; service-role key server-only, never in frontend code
- **Hosting:** Vercel (Hobby, free tier) — **not GitHub Pages**. GitHub Pages
  is static-only and cannot run the secure backend this system needs.
- **PDF:** generated on demand from live database records
  (pdf-lib / @react-pdf/renderer, chosen in Phase 5)
- **PWA:** Web App Manifest + service worker + icons, installable on Android,
  HTTPS via Vercel

## Route structure (Phase 1 skeleton)
- `/` — landing page, explains SAMS, links to login / admin / student
- `/login` — roll-number + password login (placeholder in Phase 1,
  wired to Supabase Auth in Phase 3)
- `/admin` — Super Admin dashboard, 12 planned sections (placeholder)
- `/student` — student dashboard: profile, schedule, attendance (placeholder)

Phase 2 adds the full UI for these routes. Phase 3 adds auth and RLS.
Phase 4 adds the attendance engine (sessions, location, device, QR).

## Data flow (planned)
1. Admin creates class sessions (any number per day — never a 3-class limit).
2. Admin starts a session; the server generates a short-lived, crypto-random
   QR token bound to that session.
3. Student scans the QR on their registered device; the browser sends GPS
   coordinates to the server.
4. The server checks: auth, device registration, session token, time window,
   location (Haversine distance vs campus/classroom zone + accuracy), and
   duplicate attendance — then saves the record or rejects it.
5. The client never decides attendance. A failed check shows a clear message.

## Attendance calculation
- Attendance % = Present / Total Held Classes × 100
- Cancelled sessions do not count. Students are not marked absent while a
  session is still active.
- Late / Excused treatment is a configurable policy in `system_settings`,
  not a silent change. No automatic conversion to exam marks without an
  official department policy.

## File layout
- `src/app/` — Next.js App Router pages
- `docs/` — architecture, security, deployment, database docs
- `supabase/migrations/` — PostgreSQL schema (applied in Phase 3, after the
  Supabase project exists — **not yet applied to any live database**)
- `public/` — PWA manifest and icons

## Free-tier notes
Supabase Free (~500 MB DB, ~50k monthly active users) and Vercel Hobby are
enough for 100–150 students if reports are generated on demand, not stored.
A Supabase project pauses after 7 days of inactivity and must be woken in
the Supabase dashboard. Never promise unlimited free usage.
