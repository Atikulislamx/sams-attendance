import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
        Phase 1 skeleton
      </p>
      <h1 className="mt-2 text-3xl font-bold">
        Smart Attendance Management System (SAMS)
      </h1>
      <p className="mt-4 text-slate-600 dark:text-slate-300">
        A zero-budget, location-based, device-bound academic attendance
        progressive web app for a college department in Bangladesh.
      </p>
      <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        This is a Phase 1 skeleton. Login, attendance, QR scanning, location
        checks, and reports are not built yet. No student data, no college
        name, and no demo records are shown here — those are added in later
        phases, from real records only.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/login"
          className="rounded-lg bg-blue-900 px-5 py-3 text-center font-medium text-white"
        >
          Log in
        </Link>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 px-5 py-3 text-center font-medium"
        >
          Admin dashboard
        </Link>
        <Link
          href="/student"
          className="rounded-lg border border-slate-300 px-5 py-3 text-center font-medium"
        >
          Student dashboard
        </Link>
      </div>
      <h2 className="mt-10 text-lg font-semibold">What SAMS will do</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
        <li>Student login with roll number and password</li>
        <li>One registered device per student, with admin approval for changes</li>
        <li>Campus and classroom geofencing, checked on the server</li>
        <li>Dynamic QR attendance — any number of classes per day</li>
        <li>Subject-wise and overall attendance, with on-demand PDF reports</li>
      </ul>
    </main>
  );
}
