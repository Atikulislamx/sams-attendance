// SAMS — sign-out button (Phase 2). Client wrapper around a server action.
"use client";

import { signOut } from "@/app/login/actions";

export default function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
      >
        Sign out
      </button>
    </form>
  );
}
