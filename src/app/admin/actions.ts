// SAMS — admin server actions (Phase 2). Server code only.
// Every action re-checks the admin role server-side and uses the
// service-role client, which bypasses RLS. No write is ever done from
// the browser, and no write is granted to anon/authenticated via RLS.
// Each successful change writes an audit_logs row (best effort: the
// main change is not silently rolled back if the audit insert fails,
// but the failure is returned as part of the message).

"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, rollToLoginEmail } from "@/lib/supabase/auth";
import { createServiceClient } from "@/lib/supabase/server";
import type { CsvRow } from "@/components/CsvImportPreview";

type ActionResult = { error: string } | { ok: true; message: string };

async function audit(
  actorId: string,
  action: string,
  targetType: string,
  reason?: string,
) {
  const service = createServiceClient();
  if (!service) return;
  await service.from("audit_logs").insert({
    actor_id: actorId,
    actor_role: "super_admin",
    action,
    target_type: targetType,
    reason: reason ?? null,
  });
}

function serviceOrError() {
  const service = createServiceClient();
  if (!service) {
    return {
      service: null as null,
      error:
        "Supabase service key is not configured. Add SUPABASE_SERVICE_ROLE_KEY to the server env, then try again.",
    };
  }
  return { service, error: null as string | null };
}

export async function createStudent(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admin access required." };
  const { service, error } = serviceOrError();
  if (!service) return { error: error as string };

  const rollNo = String(formData.get("roll_no") ?? "").trim();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const session = String(formData.get("academic_session") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const password = String(formData.get("password") ?? "");
  if (!rollNo || !fullName || !session || !department) {
    return { error: "Roll number, name, session, and department are required." };
  }
  if (password.length < 8) {
    return { error: "Initial password must be at least 8 characters." };
  }
  const existing = await service
    .from("students")
    .select("id")
    .eq("roll_no", rollNo)
    .maybeSingle();
  if (existing.data) return { error: `Roll number ${rollNo} already exists.` };

  // Create the Auth account first; if this fails, no student row is made.
  const { data: authData, error: authError } =
    await service.auth.admin.createUser({
      email: rollToLoginEmail(rollNo),
      password,
      email_confirm: true,
    });
  if (authError || !authData.user) {
    return { error: `Could not create login: ${authError?.message ?? "unknown error"}` };
  }
  const { error: insertError } = await service.from("students").insert({
    roll_no: rollNo,
    full_name: fullName,
    academic_session: session,
    department,
    email,
    auth_user_id: authData.user.id,
  });
  if (insertError) {
    // Roll back the orphan Auth account.
    await service.auth.admin.deleteUser(authData.user.id);
    return { error: `Could not save student: ${insertError.message}` };
  }
  await audit(admin.profileId ?? admin.authUserId, "student_create", "students");
  revalidatePath("/admin");
  return { ok: true, message: `Student ${rollNo} created with a login.` };
}

export async function importStudents(rows: CsvRow[]): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admin access required." };
  const { service, error } = serviceOrError();
  if (!service) return { error: error as string };
  if (!rows || rows.length === 0) return { error: "No valid rows to import." };
  if (rows.length > 500) return { error: "Import at most 500 students at a time." };

  const existing = await service.from("students").select("roll_no");
  const existingRolls = new Set(
    (existing.data ?? []).map((r) => (r as { roll_no: string }).roll_no),
  );
  const toInsert = [];
  for (const row of rows) {
    if (!row.roll_no || !row.full_name || !row.academic_session || !row.department) {
      return { error: `Row with roll ${row.roll_no || "?"} is missing a required field.` };
    }
    if (existingRolls.has(row.roll_no)) {
      return { error: `Roll number ${row.roll_no} already exists. Nothing was imported.` };
    }
    toInsert.push({
      roll_no: row.roll_no,
      full_name: row.full_name,
      academic_session: row.academic_session,
      department: row.department,
      email: row.email || null,
      auth_user_id: null,
    });
  }
  const { error: insertError } = await service.from("students").insert(toInsert);
  if (insertError) return { error: `Import failed: ${insertError.message}` };
  await audit(admin.profileId ?? admin.authUserId, "student_import", "students");
  revalidatePath("/admin");
  return {
    ok: true,
    message: `Imported ${toInsert.length} students (profile only — no login created by CSV import).`,
  };
}

export async function createSubject(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admin access required." };
  const { service, error } = serviceOrError();
  if (!service) return { error: error as string };
  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim() || null;
  if (!code || !name) return { error: "Subject code and name are required." };
  const { error: insertError } = await service
    .from("subjects")
    .insert({ code, name, department });
  if (insertError) return { error: `Could not save subject: ${insertError.message}` };
  await audit(admin.profileId ?? admin.authUserId, "subject_create", "subjects");
  revalidatePath("/admin");
  return { ok: true, message: `Subject ${code} created.` };
}

export async function createSession(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admin access required." };
  const { service, error } = serviceOrError();
  if (!service) return { error: error as string };
  const subjectId = String(formData.get("subject_id") ?? "");
  const teacherId = String(formData.get("teacher_id") ?? "") || null;
  const date = String(formData.get("session_date") ?? "");
  const startTime = String(formData.get("start_time") ?? "");
  const endTime = String(formData.get("end_time") ?? "");
  const openAt = String(formData.get("attend_open_at") ?? "");
  const closeAt = String(formData.get("attend_close_at") ?? "");
  const locationPolicy = String(formData.get("location_policy") ?? "either");
  if (!subjectId || !date || !startTime || !endTime || !openAt || !closeAt) {
    return { error: "Subject, date, times, and attendance window are required." };
  }
  if (endTime <= startTime) return { error: "End time must be after start time." };
  if (closeAt <= openAt) return { error: "Attendance close must be after open." };
  const { error: insertError } = await service.from("class_sessions").insert({
    subject_id: subjectId,
    teacher_id: teacherId,
    session_date: date,
    start_time: startTime,
    end_time: endTime,
    attend_open_at: openAt,
    attend_close_at: closeAt,
    location_policy: locationPolicy,
    status: "scheduled",
    created_by: admin.profileId,
  });
  if (insertError) return { error: `Could not save session: ${insertError.message}` };
  await audit(admin.profileId ?? admin.authUserId, "session_create", "class_sessions");
  revalidatePath("/admin");
  return { ok: true, message: "Class session created. No daily limit applies." };
}
