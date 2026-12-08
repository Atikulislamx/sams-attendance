# SAMS — Smart Attendance Management System

A zero-budget, location-based, device-bound academic attendance Progressive
Web App (PWA) for a college department in Bangladesh (initially 100–150
students).

> **Phase 1 status:** skeleton only. The app builds and shows placeholder
> pages for login, admin, and student dashboards. Login, QR attendance,
> location checks, device binding, and PDF reports are **not built yet**.
> No real student data, no college name, and no demo records are included.

## What it will do

- Student login with roll number and password
- One registered device per student, with Super Admin approval for changes
- Campus and classroom geofencing, checked on the server
- Dynamic QR attendance — any number of classes per day
- Subject-wise and overall attendance, with on-demand PDF reports
- Installable mobile PWA

## Tech stack

- Next.js (App Router) + React + TypeScript + Tailwind CSS
- Supabase: PostgreSQL + Auth + Row Level Security
- Hosting: Vercel (free tier) — **not GitHub Pages**, which cannot run the
  secure backend
- PDF: generated on demand from live database records (Phase 5)

## Setup (simple steps)

1. **Install Node.js 20 or newer** on your computer.
2. **Clone this repo** and go into the folder:
   ```bash
   git clone https://github.com/Atikulislamx/sams-attendance.git
   cd sams-attendance
   ```
3. **Install and run it locally:**
   ```bash
   npm install
   npm run dev
   ```
   Then open http://localhost:3000
4. **Supabase (needed from Phase 3):** create a free project at
   supabase.com. Copy `.env.example` to `.env.local` and fill in your
   Project URL and keys. **Never share your passwords or keys in chat,
   and never commit `.env.local`.**
5. **Database:** in Phase 3, apply `supabase/migrations/0001_initial_schema.sql`
   in the Supabase SQL Editor. It has not been applied to any live database yet.
6. **Deploy (Phase 7, after testing):** import this repo in Vercel, add the
   Supabase env vars, and deploy.

## Project layout

- `src/app/` — pages: `/`, `/login`, `/admin`, `/student`
- `docs/` — `ARCHITECTURE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `DATABASE.md`
- `supabase/migrations/` — database schema (Phase 1, not yet applied)
- `public/` — PWA manifest and icon

## Honest limits

- A browser PWA cannot perfectly identify a physical device, and ordinary
  GPS cannot detect every fake-GPS app. SAMS reduces the risk with secure
  device tokens, server-side location checks, short-lived QR tokens, and
  audit logs — it does not claim to eliminate it.
- No biometrics or facial recognition.
- Attendance needs an active internet connection. No offline attendance
  is silently accepted.

## Zero budget

Free tiers only: GitHub, Supabase Free, Vercel Hobby. No domains,
subscriptions, or paid services are bought for this project.

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/SECURITY.md](docs/SECURITY.md)
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [docs/DATABASE.md](docs/DATABASE.md)
- Phase 0 audit: kept in the project workspace (not in this repo).
