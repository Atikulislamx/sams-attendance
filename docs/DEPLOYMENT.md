# SAMS — Deployment (Phase 1)

## Hosting decision
- **Vercel (Hobby, free tier)** — chosen in Phase 0.
- **GitHub Pages is NOT used** for this app: it is static-only and cannot
  run the secure server backend (auth checks, QR tokens, location checks,
  PDF generation from live data).

## Prerequisites (owner steps, simple language)
1. **GitHub** — repo `Atikulislamx/sams-attendance` already exists.
   (Public at creation; consider making it private before real student
   data is added.)
2. **Supabase** — NOT created yet at Phase 1. Create a free project at
   supabase.com, save the database password somewhere safe (never in
   chat), and keep the Project URL + anon key ready. The service-role key
   goes into Vercel env vars only — never in chat, never in the repo.
3. **Vercel** — connected. Import the GitHub repo, add the Supabase env
   vars, deploy.

## Environment variables (see `.env.example`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `NEXT_PUBLIC_APP_URL`

## Deploy steps (Phase 7, after testing)
1. Apply the SQL in `supabase/migrations/0001_initial_schema.sql` to the
   Supabase project (SQL Editor or Supabase CLI).
2. Confirm RLS is enabled and policies are in place.
3. Set env vars in Vercel (Project > Settings > Environment Variables).
4. Deploy from Vercel (import repo, or push to `main`).
5. Test: student login, invalid login, duplicate attendance, unregistered
   device, out-of-zone location, expired QR, cancelled class, variable
   daily class counts, PDF accuracy, teacher access, student isolation.
6. Deploy to production only after those tests pass **and** the owner
   approves.

## Free-tier watch-outs
- Supabase Free projects pause after 7 days of inactivity — wake the
  project in the Supabase dashboard if the app stops responding.
- Vercel Hobby has bandwidth / function limits; fine for 100–150 students.
- Never purchase domains, subscriptions, credits, or paid services
  without explicit owner approval.
