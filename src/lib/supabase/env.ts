// SAMS — environment access (Phase 2).
// Keys are read from process.env only, never hardcoded, never logged.
// SUPABASE_SERVICE_ROLE_KEY is server-only and must never be imported
// by client components. Missing env is a normal, displayable state:
// pages show "setup needed" instead of crashing the build.

export interface SupabaseEnv {
  url: string | null;
  anonKey: string | null;
  serviceRoleKey: string | null;
  /** True when the browser-safe (anon) config is present. */
  configured: boolean;
  /** True when the server-only service-role key is present. */
  serviceConfigured: boolean;
  missing: string[];
}

export function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? null;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null;
  // Server only. Never reference this from a "use client" file.
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
  const missing: string[] = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!anonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  return {
    url,
    anonKey,
    serviceRoleKey,
    configured: Boolean(url && anonKey),
    serviceConfigured: Boolean(url && serviceRoleKey),
    missing,
  };
}
