import Link from "next/link";

export default function StudentPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-bold">Student dashboard</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        Your profile, daily schedule, attendance, and percentages — only your
        own records.
      </p>
      <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        Phase 1 placeholder — no student data is loaded yet. The schedule, QR
        scanner, location check, and attendance history are built in Phases 2
        and 4, using real records from the database. Students never see
        another student&apos;s records.
      </p>
      <ul className="mt-6 space-y-2">
        {[
          "My profile",
          "Today's schedule",
          "Active attendance session / QR scan",
          "My attendance history",
          "Subject-wise attendance",
          "Overall attendance percentage",
        ].map((s) => (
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
