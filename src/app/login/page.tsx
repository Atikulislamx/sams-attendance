import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        Students log in with their roll number and password. Teachers and the
        Super Admin use their own accounts.
      </p>
      <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        Phase 1 placeholder — the login form is not wired up yet. Real
        authentication (Supabase Auth, server-side) is built in Phase 3. No
        credentials are stored or checked here.
      </p>
      <form className="mt-6 space-y-4">
        <div>
          <label htmlFor="roll" className="block text-sm font-medium">
            Roll number
          </label>
          <input
            id="roll"
            name="roll"
            type="text"
            autoComplete="username"
            placeholder="e.g. 2024-001"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <button
          type="submit"
          disabled
          className="w-full cursor-not-allowed rounded-lg bg-blue-900 px-5 py-3 font-medium text-white opacity-50"
        >
          Log in (coming in Phase 3)
        </button>
      </form>
      <p className="mt-6 text-sm">
        <Link href="/" className="text-blue-700 underline dark:text-blue-300">
          Back to home
        </Link>
      </p>
    </main>
  );
}
