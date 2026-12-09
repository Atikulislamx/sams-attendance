// SAMS — add-subject form (Phase 2, admin only).
// Client wrapper so the 2-arg server action can be used with useActionState.
"use client";

import { useActionState } from "react";
import { createSubject } from "@/app/admin/actions";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900";

export default function SubjectForm() {
  const [state, action, pending] = useActionState(createSubject, {
    error: "",
  } as { error: string } | { ok: true; message: string });
  return (
    <form action={action} className="mt-3 grid gap-3 sm:grid-cols-3">
      <input name="code" placeholder="Code, e.g. ENG-101" required className={inputClass} aria-label="Subject code" />
      <input name="name" placeholder="Subject name" required className={inputClass} aria-label="Subject name" />
      <input name="department" placeholder="Department" className={inputClass} aria-label="Department" />
      <button type="submit" disabled={pending} className="rounded-lg bg-blue-900 px-4 py-2 text-white disabled:opacity-50 sm:col-span-3">
        {pending ? "Adding…" : "Add subject"}
      </button>
      {"error" in state && state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300 sm:col-span-3">{state.error}</p>
      ) : null}
      {"ok" in state && state.ok ? (
        <p className="mt-2 text-sm text-green-700 dark:text-green-300 sm:col-span-3">{state.message}</p>
      ) : null}
    </form>
  );
}
