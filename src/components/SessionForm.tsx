// SAMS — create-session form (Phase 2, admin only).
// Client wrapper so the 2-arg server action can be used with useActionState.
"use client";

import { useActionState } from "react";
import { createSession } from "@/app/admin/actions";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900";

type Subject = { id: string; code: string; name: string };
type Teacher = { id: string; full_name: string };

export default function SessionForm({ subjects, teachers }: { subjects: Subject[]; teachers: Teacher[] }) {
  const [state, action, pending] = useActionState(createSession, {
    error: "",
  } as { error: string } | { ok: true; message: string });
  return (
    <form action={action} className="mt-3 grid gap-3 sm:grid-cols-2">
      <select name="subject_id" required className={inputClass} aria-label="Subject">
        <option value="">Choose subject…</option>
        {subjects.map((s) => (<option key={s.id} value={s.id}>{s.code} — {s.name}</option>))}
      </select>
      <select name="teacher_id" className={inputClass} aria-label="Teacher (optional)">
        <option value="">Teacher (optional)…</option>
        {teachers.map((t) => (<option key={t.id} value={t.id}>{t.full_name}</option>))}
      </select>
      <input name="session_date" type="date" required className={inputClass} aria-label="Session date" />
      <select name="location_policy" className={inputClass} aria-label="Location policy">
        <option value="either">Either zone</option>
        <option value="campus">Campus only</option>
        <option value="classroom">Classroom only</option>
      </select>
      <input name="start_time" type="time" required className={inputClass} aria-label="Start time" />
      <input name="end_time" type="time" required className={inputClass} aria-label="End time" />
      <input name="attend_open_at" type="datetime-local" required className={inputClass} aria-label="Attendance opens" />
      <input name="attend_close_at" type="datetime-local" required className={inputClass} aria-label="Attendance closes" />
      <button type="submit" disabled={pending} className="rounded-lg bg-blue-900 px-4 py-2 text-white disabled:opacity-50 sm:col-span-2">
        {pending ? "Creating…" : "Create session"}
      </button>
      {"error" in state && state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300 sm:col-span-2">{state.error}</p>
      ) : null}
      {"ok" in state && state.ok ? (
        <p className="mt-2 text-sm text-green-700 dark:text-green-300 sm:col-span-2">{state.message}</p>
      ) : null}
    </form>
  );
}
