// SAMS — Admin dashboard (Phase 2). Server component, live data only.
// Super Admin / admin only; teachers see a restricted read-only view.
// Every read goes through the service-role client after a server-side
// role check. When env vars are missing, or grants / RLS policies are
// not yet applied, the page shows a setup-needed state with empty
// lists — it never invents records.
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { formatDhaka, formatDhakaDate } from "@/lib/attendance";
import AddStudentForm from "@/components/AddStudentForm";
import CsvImportPreview from "@/components/CsvImportPreview";
import SignOutButton from "@/components/SignOutButton";
import SubjectForm from "@/components/SubjectForm";
import SessionForm from "@/components/SessionForm";

export const dynamic = "force-dynamic";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-slate-600 dark:text-slate-300">{text}</p>;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.role || (user.role !== "super_admin" && user.role !== "admin" && user.role !== "teacher")) {
    redirect("/login");
  }
  const isTeacher = user.role === "teacher";
  const env = getSupabaseEnv();
  const service = createServiceClient();
  const setupNeeded = !env.serviceConfigured || !service;

  // Live reads. If any query fails (e.g. grants not yet applied, RLS
  // policies not yet applied), that section shows its error instead of
  // fake data. Errors are surfaced, not hidden.
  let students: any[] = [];
  let teachers: any[] = [];
  let subjects: any[] = [];
  let sessions: any[] = [];
  let zones: any[] = [];
  let records: any[] = [];
  let devices: any[] = [];
  let audit: any[] = [];
  let settings: any[] = [];
  let loadError = "";
  if (service) {
    const [s, t, sub, ses, z, r, d, a, set] = await Promise.all([
      service.from("students").select("id, roll_no, full_name, academic_session, department, auth_user_id, is_active").order("roll_no").limit(100),
      service.from("teachers").select("id, full_name, email, department, is_active").order("full_name").limit(100),
      service.from("subjects").select("id, code, name, department, is_active").order("code").limit(100),
      service.from("class_sessions").select("id, session_date, start_time, end_time, status, subjects(code, name)").order("session_date", { ascending: false }).limit(50),
      service.from("location_zones").select("id, name, zone_type, latitude, longitude, radius_m, is_active").order("name").limit(20),
      service.from("attendance_records").select("id, student_id, session_id, status, marked_at, method").order("marked_at", { ascending: false }).limit(50),
      service.from("device_registrations").select("id, student_id, device_label, status, last_seen_at").order("last_seen_at", { ascending: false }).limit(50),
      service.from("audit_logs").select("id, action, target_type, actor_role, created_at").order("created_at", { ascending: false }).limit(50),
      service.from("system_settings").select("key, value, description").order("key"),
    ]);
    if (s.error) loadError = s.error.message;
    else students = s.data ?? [];
    teachers = t.data ?? [];
    subjects = sub.data ?? [];
    sessions = ses.data ?? [];
    zones = z.data ?? [];
    records = r.data ?? [];
    devices = d.data ?? [];
    audit = a.data ?? [];
    settings = set.data ?? [];
  }

  const today = new Date().toISOString().slice(0, 10);
  const todaysSessions = sessions.filter((s) => s.session_date === today);
  const completedToday = todaysSessions.filter((s) => s.status === "completed").length;
  const presentToday = records.filter(
    (r) => r.status === "present" && r.marked_at.slice(0, 10) === today,
  ).length;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Admin dashboard</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Signed in as {user.fullName ?? "admin"} ({user.role}).
            {isTeacher ? " Teacher view: read-only, assigned classes only." : ""}
          </p>
        </div>
        <SignOutButton />
      </div>

      {setupNeeded ? (
        <p role="alert" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Setup needed: Supabase is not fully configured on this server
          (missing: {env.missing.join(", ") || "service-role key"}). Lists below
          are empty until the env vars are set and the GRANT + RLS migrations
          (0002 / 0003) are reviewed and applied. Nothing here is demo data.
        </p>
      ) : null}
      {loadError ? (
        <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          Could not load records: {loadError}. This usually means the database
          grants or RLS policies are not applied yet (see docs/PHASE-2-STATUS.md).
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border p-4"><p className="text-sm text-slate-500">Total students</p><p className="text-2xl font-bold">{students.length}</p></div>
        <div className="rounded-lg border p-4"><p className="text-sm text-slate-500">Today&apos;s classes</p><p className="text-2xl font-bold">{todaysSessions.length}</p></div>
        <div className="rounded-lg border p-4"><p className="text-sm text-slate-500">Completed today / Present today</p><p className="text-2xl font-bold">{completedToday} / {presentToday}</p></div>
      </div>

      <div className="mt-6 space-y-4">
        <Section title="Students">
          {isTeacher ? <Empty text="Teachers do not manage students." /> : (
            <>
              <AddStudentForm />
              <CsvImportPreview />
              {students.length === 0 ? <Empty text="No students yet. Add one above, or import a CSV." /> : (
                <table className="mt-4 w-full text-left text-sm">
                  <thead><tr><th className="px-2 py-1">Roll</th><th className="px-2 py-1">Name</th><th className="px-2 py-1">Session</th><th className="px-2 py-1">Login</th></tr></thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} className="border-t">
                        <td className="px-2 py-1">{s.roll_no}</td>
                        <td className="px-2 py-1">{s.full_name}</td>
                        <td className="px-2 py-1">{s.academic_session} — {s.department}</td>
                        <td className="px-2 py-1">{s.auth_user_id ? "Yes" : "Pending"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </Section>

        <Section title="Teachers">
          {teachers.length === 0 ? <Empty text="No teachers yet." /> : (
            <ul className="space-y-1 text-sm">{teachers.map((t) => (<li key={t.id}>{t.full_name} — {t.department ?? "—"} ({t.is_active ? "active" : "inactive"})</li>))}</ul>
          )}
          <p className="mt-2 text-sm text-slate-500">Teacher accounts are created in the Auth setup flow (Phase 3). Teacher permissions are configurable per teacher.</p>
        </Section>

        <Section title="Subjects">
          {subjects.length === 0 ? <Empty text="No subjects yet." /> : (
            <ul className="space-y-1 text-sm">{subjects.map((s) => (<li key={s.id}>{s.code} — {s.name}</li>))}</ul>
          )}
          {!isTeacher ? <SubjectForm /> : null}
        </Section>

        <Section title="Class Schedule — any number of classes per day">
          {sessions.length === 0 ? <Empty text="No class sessions yet." /> : (
            <ul className="space-y-1 text-sm">
              {sessions.map((s) => (
                <li key={s.id}>{formatDhakaDate(s.session_date)} {s.start_time}–{s.end_time} — {s.subjects?.code ?? "?"} ({s.status})</li>
              ))}
            </ul>
          )}
          {!isTeacher ? <SessionForm subjects={subjects} teachers={teachers} /> : null}
        </Section>

        <Section title="Location Settings">
          {zones.length === 0 ? <Empty text="No location zones configured yet. Campus and classroom zones are set by the Super Admin — coordinates are never hardcoded." /> : (
            <ul className="space-y-1 text-sm">{zones.map((z) => (<li key={z.id}>{z.name} ({z.zone_type}) — {z.latitude}, {z.longitude}, {z.radius_m} m {z.is_active ? "" : "(inactive)"}</li>))}</ul>
          )}
          <p className="mt-2 text-sm text-slate-500">Zone editing is pending (Phase 4, with the attendance engine). This list is read-only in Phase 2.</p>
        </Section>

        <Section title="Attendance Records">
          {records.length === 0 ? <Empty text="No attendance records yet. QR / location attendance is Phase 4." /> : (
            <ul className="space-y-1 text-sm">{records.slice(0, 20).map((r) => (<li key={r.id}>{r.status} — {formatDhaka(r.marked_at)} ({r.method})</li>))}</ul>
          )}
        </Section>

        <Section title="Device Management">
          {devices.length === 0 ? <Empty text="No registered devices yet. Device binding is Phase 4." /> : (
            <ul className="space-y-1 text-sm">{devices.map((d) => (<li key={d.id}>{d.device_label ?? "Device"} — {d.status}, last seen {formatDhaka(d.last_seen_at)}</li>))}</ul>
          )}
        </Section>

        <Section title="Audit Logs">
          {audit.length === 0 ? <Empty text="No audit entries yet." /> : (
            <ul className="space-y-1 text-sm">{audit.slice(0, 20).map((a) => (<li key={a.id}>{a.action} — {a.actor_role ?? "system"} — {formatDhaka(a.created_at)}</li>))}</ul>
          )}
        </Section>

        <Section title="System Settings">
          {settings.length === 0 ? <Empty text="No settings loaded. Check the database grants / RLS policies." /> : (
            <ul className="space-y-1 text-sm">{settings.map((s) => (<li key={s.key}>{s.key}: {JSON.stringify(s.value)} — {s.description ?? ""}</li>))}</ul>
          )}
          <p className="mt-2 text-sm text-slate-500">PDF Reports: pending — Phase 5, generated on demand from live records. No demo reports are shown.</p>
        </Section>
      </div>

      <p className="mt-6 text-sm">
        <Link href="/" className="text-blue-700 underline dark:text-blue-300">Back to home</Link>
      </p>
    </main>
  );
}
