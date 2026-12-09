// SAMS — CSV import preview (Phase 2, admin only).
// Parses the CSV in the browser for preview only. Nothing is saved
// from this component: the admin reviews the preview, then the server
// action re-validates every row before inserting. Imported students get
// a profile row only — no login is created by CSV import. A login is
// created per student with the Add Student form, or in the Auth setup
// flow (Phase 3).
"use client";

import { useState } from "react";
import { importStudents } from "@/app/admin/actions";

export interface CsvRow {
  roll_no: string;
  full_name: string;
  academic_session: string;
  department: string;
  email: string;
}

function parseCsv(text: string): { rows: CsvRow[]; errors: string[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const errors: string[] = [];
  const rows: CsvRow[] = [];
  if (lines.length === 0) return { rows, errors: ["File is empty."] };
  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const need = ["roll_no", "full_name", "academic_session", "department"];
  for (const col of need) {
    if (!header.includes(col)) errors.push(`Missing column: ${col}`);
  }
  if (errors.length > 0) return { rows, errors };
  const seen = new Set<string>();
  lines.slice(1).forEach((line, i) => {
    const cells = line.split(",").map((c) => c.trim());
    const get = (name: string) => cells[header.indexOf(name)] ?? "";
    const row: CsvRow = {
      roll_no: get("roll_no"),
      full_name: get("full_name"),
      academic_session: get("academic_session"),
      department: get("department"),
      email: get("email"),
    };
    if (!row.roll_no || !row.full_name || !row.academic_session || !row.department) {
      errors.push(`Row ${i + 2}: missing required field.`);
      return;
    }
    if (seen.has(row.roll_no)) {
      errors.push(`Row ${i + 2}: duplicate roll number ${row.roll_no} in file.`);
      return;
    }
    seen.add(row.roll_no);
    rows.push(row);
  });
  return { rows, errors };
}

export default function CsvImportPreview() {
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function onFile(file: File) {
    setResult("");
    const { rows: parsed, errors: errs } = parseCsv(await file.text());
    setRows(parsed);
    setErrors(errs);
  }

  async function onImport() {
    setBusy(true);
    setResult("");
    const res = await importStudents(rows);
    setBusy(false);
    if ("error" in res) setResult(`Error: ${res.error}`);
    else setResult(res.message);
  }

  return (
    <div className="mt-4">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Columns: roll_no, full_name, academic_session, department, email
        (optional). Preview first — nothing is saved until you press Import.
        Imported students have no login until one is created for them.
      </p>
      <input
        type="file"
        accept=".csv,text/csv"
        aria-label="Choose CSV file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onFile(f);
        }}
        className="mt-3 block text-sm"
      />
      {errors.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm text-red-700 dark:text-red-300">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}
      {rows.length > 0 ? (
        <>
          <p className="mt-3 text-sm font-medium">
            Preview: {rows.length} valid row{rows.length === 1 ? "" : "s"}
          </p>
          <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2">Roll</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Session</th>
                  <th className="px-3 py-2">Department</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((r) => (
                  <tr key={r.roll_no} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-3 py-2">{r.roll_no}</td>
                    <td className="px-3 py-2">{r.full_name}</td>
                    <td className="px-3 py-2">{r.academic_session}</td>
                    <td className="px-3 py-2">{r.department}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => void onImport()}
            disabled={busy || errors.length > 0}
            className="mt-3 rounded-lg bg-blue-900 px-5 py-2 font-medium text-white disabled:opacity-50"
          >
            {busy ? "Importing…" : `Import ${rows.length} students`}
          </button>
        </>
      ) : null}
      {result ? <p className="mt-2 text-sm">{result}</p> : null}
    </div>
  );
}
