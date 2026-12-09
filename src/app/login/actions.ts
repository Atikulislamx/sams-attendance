// SAMS — login server actions (Phase 2). Server code only.
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, rollToLoginEmail } from "@/lib/supabase/auth";

export type LoginResult = { error: string } | { ok: true };

/**
 * Sign in with roll number + password. The roll is mapped to a private
 * login id (roll@sams.local, never a real email). Errors are generic on
 * purpose: never reveal whether the roll or the password was wrong.
 * No rate limiting is wired yet — that is a Phase 3 hardening task and
 * is listed as pending in docs/PHASE-2-STATUS.md.
 */
export async function signInWithRoll(
  _prev: LoginResult,
  formData: FormData,
): Promise<LoginResult> {
  const roll = String(formData.get("roll") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!roll || !password) {
    return { error: "Enter your roll number and password." };
  }
  const supabase = await createClient();
  if (!supabase) {
    return {
      error:
        "Supabase is not configured yet. Ask the Super Admin to add the Supabase env vars, then try again.",
    };
  }
  const email = rollToLoginEmail(roll);
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) {
    return { error: "Invalid roll number or password." };
  }
  const user = await getCurrentUser();
  if (!user || !user.role) {
    // Signed in, but no SAMS profile is linked to this Auth account.
    await supabase.auth.signOut();
    return {
      error:
        "This account is not linked to a student, teacher, or admin profile. Ask the Super Admin to link it.",
    };
  }
  if (user.role === "student") redirect("/student");
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/login");
}
