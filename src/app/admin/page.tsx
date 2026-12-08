import Link from "next/link";

const sections = [
  "Overview",
  "Students",
  "Teachers",
  "Subjects",
  "Class Schedule",
  "Attendance Sessions",
  "Location Settings",
  "Attendance Records",
  "PDF Reports",
  "Device Management",
  "Audit Logs",
  "System Settings",
];

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        Super Admin only. Teachers get separate, restricted accounts.
      </p>
      <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        Phase 1 placeholder — no admin functions work yet. The 12 sections
        below are the planned navigation, built in Phase 2, with server-side
        authorization in Phase 3. No real records are shown.
      </p>
      <ul className="mt-6 space-y-2">
        {sections.map((s) => (
          <li
            key={s}
            className="rounded-lg border border-slate-200 px-4 py-3 dark:border-slate-800"
          >
            {s}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm">
        <Link href="/" className="text-blue-700 underline dark:text-blue-300">
          Back to home
        </Link>
      </p>
    </main>
  );
}
