// SAMS — auth helpers (Phase 2). Server code only.
// Roll number -> private login id. The login id is NOT a real email
// address and is never shown as one. Passwords live only in Supabase
// Auth; no password column exists in any table.

import type { Role } from "../types";
import { createClient, createServiceClient } from "./server";

export function rollToLoginEmail(roll: string): string {
  const clean = roll
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-");
  return `${clean}@sams.local`;
}

export interface CurrentUser {
  authUserId: string;
  role: Role | null;
  /** students.id / teachers.id / admins.id, whichever matched. */
  profileId: string | null;
  fullName: string | null;
}

/**
 * Resolve the signed-in user to a SAMS role, checking admins, then
 * teachers, then students, via the service-role client (which bypasses
 * RLS). Returns null when there is no session or no linked profile.
 * The service client is used for the lookup only; the user's own
 * session is still validated through the anon client first.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const authUserId = data.user.id;
  const service = createServiceClient();
  if (!service) return null;

  const admin = await service
    .from("admins")
    .select("id, full_name, role")
    .eq("auth_user_id", authUserId)
    .eq("is_active", true)
    .maybeSingle();
  if (admin.data) {
    return {
      authUserId,
      role: admin.data.role as Role,
      profileId: admin.data.id as string,
      fullName: admin.data.full_name as string,
    };
  }

  const teacher = await service
    .from("teachers")
    .select("id, full_name")
    .eq("auth_user_id", authUserId)
    .eq("is_active", true)
    .maybeSingle();
  if (teacher.data) {
    return {
      authUserId,
      role: "teacher",
      profileId: teacher.data.id as string,
      fullName: teacher.data.full_name as string,
    };
  }

  const student = await service
    .from("students")
    .select("id, full_name")
    .eq("auth_user_id", authUserId)
    .eq("is_active", true)
    .maybeSingle();
  if (student.data) {
    return {
      authUserId,
      role: "student",
      profileId: student.data.id as string,
      fullName: student.data.full_name as string,
    };
  }

  return { authUserId, role: null, profileId: null, fullName: null };
}

export async function requireAdmin(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "super_admin" && user.role !== "admin"))
    return null;
  return user;
}
