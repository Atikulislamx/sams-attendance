// SAMS — attendance calculations (Phase 2).
// Only completed, actually held classes count in the denominator.
// Cancelled sessions never count. Students are not marked absent while
// a session is still active — absence is only a finalised record.
// Late / Excused handling follows system_settings, never a silent rule.

import type { AttendanceRow, ClassSessionRow } from "./types";

export interface AttendancePolicy {
  /** Default from 0001 seed: "late_counts_as_present". */
  lateCountsAsPresent: boolean;
  /** Default from 0001 seed: "excused_excluded_from_denominator". */
  excusedExcludedFromDenominator: boolean;
}

export function policyFromSettings(
  settings: { key: string; value: unknown }[],
): AttendancePolicy {
  const get = (key: string) =>
    settings.find((s) => s.key === key)?.value as string | undefined;
  return {
    lateCountsAsPresent: get("late_policy") !== "late_counts_as_absent",
    excusedExcludedFromDenominator:
      get("excused_policy") !== "excused_counts_in_denominator",
  };
}

export interface AttendanceSummary {
  held: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  percentage: number | null; // null when no held classes yet
}

export function summarise(
  sessions: Pick<ClassSessionRow, "id" | "status">[],
  records: Pick<AttendanceRow, "session_id" | "status">[],
  policy: AttendancePolicy,
): AttendanceSummary {
  const heldSessions = sessions.filter((s) => s.status === "completed");
  const heldIds = new Set(heldSessions.map((s) => s.id));
  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;
  for (const r of records) {
    if (!heldIds.has(r.session_id)) continue;
    if (r.status === "present") present += 1;
    else if (r.status === "late") late += 1;
    else if (r.status === "absent") absent += 1;
    else if (r.status === "excused") excused += 1;
  }
  const countedPresent = present + (policy.lateCountsAsPresent ? late : 0);
  const denominator =
    heldSessions.length -
    (policy.excusedExcludedFromDenominator ? excused : 0);
  return {
    held: heldSessions.length,
    present,
    late,
    absent,
    excused,
    percentage:
      denominator > 0 ? Math.round((countedPresent / denominator) * 1000) / 10 : null,
  };
}

/** Format a UTC timestamp for display in Asia/Dhaka. */
export function formatDhaka(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

/** Format a YYYY-MM-DD date for display in Asia/Dhaka. */
export function formatDhakaDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  }).format(new Date(`${date}T00:00:00Z`));
}
