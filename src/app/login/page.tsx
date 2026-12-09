// SAMS — login page (Phase 2). Real Supabase Auth via server action.
"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInWithRoll } from "./actions";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signInWithRoll, {
    error: "",
  } as { error: string } | { ok: true });

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        Students log in with their roll number and password. Teachers and the
        Super Admin use their own accounts.
      </p>
      {"error" in state && state.error ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        >
          {state.error}
        </p>
      ) : null}
      <form action={action} className="mt-6 space-y-4">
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
            required
            className={inputClass}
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
            required
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-blue-900 px-5 py-3 font-medium text-white disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Log in"}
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
