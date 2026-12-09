// SAMS — add-student form (Phase 2, admin only).
// The admin sets an initial password here; it is sent to the server
// action only, never stored in the browser, and used once to create the
// Supabase Auth account. CSV import (profile-only) is separate: it
// creates no login — see CsvImportPreview.
"use client";

import { useActionState } from "react";
import { createStudent } from "@/app/admin/actions";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900";

export default function AddStudentForm() {
  const [state, action, pending] = useActionState(createStudent, {
    error: "",
  } as { error: string } | { ok: true; message: string });

  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="roll_no" className="block text-sm font-medium">
          Roll number
        </label>
        <input id="roll_no" name="roll_no" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium">
          Full name
        </label>
        <input id="full_name" name="full_name" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="academic_session" className="block text-sm font-medium">
          Academic session
        </label>
        <input
          id="academic_session"
          name="academic_session"
          placeholder="e.g. 2025-26"
          required
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="department" className="block text-sm font-medium">
          Department
        </label>
        <input id="department" name="department" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          Email (optional)
        </label>
        <input id="email" name="email" type="email" className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-medium">
          Initial password (min 8 characters)
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-blue-900 px-5 py-2 font-medium text-white disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create student + login"}
        </button>
        {"error" in state && state.error ? (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
            {state.error}
          </p>
        ) : null}
        {"ok" in state && state.ok ? (
          <p className="mt-2 text-sm text-green-700 dark:text-green-300">
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
