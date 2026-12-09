// SAMS — Student dashboard (Phase 2). Server component, own records only.
// The student is resolved server-side; every query is filtered to that
// student's id. If the session is missing or the profile is not a
// student, redirect to login. No other student's data is ever fetched.
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import {
  formatDhaka,
  formatDhakaDate,
  policyFromSettings,
  summarise,
} from "@/lib/attendance";
import SignOutButton from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "student" || !user.profileId) redirect("/login");
  const env = getSupabaseEnv();
  const service = createServiceClient();
  const setupNeeded = !env.serviceConfigured || !service;

  let profile: any = null;
  let enrollments: any[] = [];
  let subjects: any[] = [];
  let sessions: any[] = [];
  let records: any[] = [];
  let settings: any[] = [];
  let loadError = "";
  if (service) {
    const [p, e, s, r, set] = await Promise.all([
      service.from("students").select("*").eq("id", user.profileId).maybeSingle(),
      service.from("student_enrollments").select("subject_id").eq("student_id", user.profileId),
      service.from("subjects").select("id, code, name").order("code"),
      service.from("attendance_records").select("*").eq("student_id", user.profileId).order("marked_at", { ascending: false }).limit(100),
      service.from("system_settings").select("key, value"),
    ]);
    if (p.error) loadError = p.error.message;
    profile = p.data ?? null;
    enrollments = e.data ?? [];
    subjects = s.data ?? [];
    records = r.data ?? [];
    settings = set.data ?? [];
    const enrolledIds = new Set(enrollments.map((x) => x.subject_id));
    const allSessions = await service
      .from("class_sessions")
      .select("id, subject_id, session_date, start_time, end_time, status, subjects(code, name)")
      .order("session_date", { ascending: false })
      .limit(200);
    sessions = (allSessions.data ?? []).filter((x) => enrolledIds.has(x.subject_id));
  }

  const today = new Date().toISOString().slice(0, 10);
  const todaysSessions = sessions.filter((s) => s.session_date === today);
  const policy = policyFromSettings(settings);
  const overall = summarise(sessions, records, policy);
  const subjectSummaries = subjects
    .filter((sub) => enrollments.some((e) => e.subject_id === sub.id))
    .map((sub) => ({
      subject: sub,
      summary: summarise(
        sessions.filter((s) => s.subject_id === sub.id),
        records,
        policy,
      ),
    }));

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Student dashboard</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            {profile ? `${profile.full_name} — Roll ${profile.roll_no}` : user.fullName ?? "Student"}
          </p>
        </div>
        <SignOutButton />
      </div>

      {setupNeeded ? (
        <p role="alert" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Setup needed: the server Supabase config is incomplete, so live
          records cannot be loaded yet. No demo data is shown.
        </p>
      ) : null}
      {loadError ? (
        <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          Could not load your records: {loadError}. This usually means the
          database grants or RLS policies are not applied yet.
        </p>
      ) : null}

      <section className="mt-6 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold">My profile / আমার প্রোফাইল</h2>
        {profile ? (
          <ul className="mt-2 space-y-1 text-sm">
            <li>Roll: {profile.roll_no}</li>
            <li>Name: {profile.full_name}</li>
            <li>Session: {profile.academic_session}</li>
            <li>Department: {profile.department}</li>
            {profile.email ? <li>Email: {profile.email}</li> : null}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-600">No profile found for this account.</p>
        )}
      </section>

      <section className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold">Overall attendance</h2>
        <p className="mt-2 text-3xl font-bold">
          {overall.percentage === null ? "—" : `${overall.percentage}%`}
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Held classes: {overall.held} · Present: {overall.present} · Late: {overall.late} ·
          Absent: {overall.absent} · Excused: {overall.excused}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Only completed classes count. Late counts as present and Excused is
          excluded from the total, per the current department policy in
          system_settings. Attendance is never converted to exam marks here.
        </p>
      </section>

      <section className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold">Today&apos;s schedule / আজকের ক্লাস</h2>
        {todaysSessions.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No classes scheduled for today.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {todaysSessions.map((s) => (
              <li key={s.id}>
                {s.start_time}–{s.end_time} — {s.subjects?.code ?? "?"} ({s.status})
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-sm text-slate-500">
          QR attendance scanning is Phase 4 — not available in this dashboard yet.
        </p>
      </section>

      <section className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold">Subject-wise attendance</h2>
        {subjectSummaries.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">You are not enrolled in any subjects yet.</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {subjectSummaries.map(({ subject, summary }) => (
              <li key={subject.id}>
                {subject.code} — {subject.name}:{" "}
                {summary.percentage === null ? "—" : `${summary.percentage}%`} ({summary.present}/
                {summary.held} held)
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold">My attendance history</h2>
        {records.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No attendance records yet.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {records.slice(0, 30).map((r) => (
              <li key={r.id}>
                {r.status} — {formatDhaka(r.marked_at)} ({r.method})
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Dates and times are shown in Asia/Dhaka; records are stored in UTC.
        </p>
      </section>

      <p className="mt-6 text-sm">
        <Link href="/" className="text-blue-700 underline dark:text-blue-300">Back to home</Link>
      </p>
    </main>
  );
}
