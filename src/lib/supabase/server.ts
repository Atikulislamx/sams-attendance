// SAMS — Supabase server clients (Phase 2). Server code only.
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

/**
 * Anon (user-session) client. Respects RLS. Returns null when the
 * public env vars are missing, so pages can show a setup-needed state
 * instead of crashing at build time or at runtime.
 */
export async function createClient() {
  const env = getSupabaseEnv();
  if (!env.url || !env.anonKey) return null;
  const cookieStore = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component where set is not allowed.
          // Middleware refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Service-role client. Bypasses RLS by design. Server-only, used only
 * in server actions / route handlers after a role check. Returns null
 * when the service-role key is not configured. Never import this file
 * (or the key) from client code.
 */
export function createServiceClient() {
  const env = getSupabaseEnv();
  if (!env.url || !env.serviceRoleKey) return null;
  return createSupabaseClient(env.url, env.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
