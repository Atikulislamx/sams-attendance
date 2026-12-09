// SAMS — shared types (Phase 2). Mirrors 0001_initial_schema.sql exactly.
// No demo data. All values come from Supabase at runtime.

export type Role = "super_admin" | "admin" | "teacher" | "student";

export interface StudentRow {
  id: string;
  roll_no: string;
  full_name: string;
  academic_session: string;
  department: string;
  email: string | null;
  auth_user_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AdminRow {
  id: string;
  auth_user_id: string;
  full_name: string;
  role: "super_admin" | "admin";
  is_active: boolean;
}

export interface TeacherRow {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  email: string | null;
  department: string | null;
  permissions: Record<string, unknown>;
  is_active: boolean;
}

export interface SubjectRow {
  id: string;
  code: string;
  name: string;
  department: string | null;
  is_active: boolean;
}

export interface EnrollmentRow {
  id: string;
  student_id: string;
  subject_id: string;
  academic_session: string;
}

export interface ClassSessionRow {
  id: string;
  subject_id: string;
  teacher_id: string | null;
  session_date: string;
  start_time: string;
  end_time: string;
  attend_open_at: string;
  attend_close_at: string;
  location_policy: "campus" | "classroom" | "either";
  status: "scheduled" | "active" | "completed" | "cancelled";
  created_by: string | null;
  subjects?: { code: string; name: string } | null;
  teachers?: { full_name: string } | null;
}

export interface AttendanceRow {
  id: string;
  student_id: string;
  session_id: string;
  status: "present" | "late" | "absent" | "excused";
  marked_at: string;
  latitude: number | null;
  longitude: number | null;
  accuracy_m: number | null;
  method: string;
  correction_reason: string | null;
}

export interface DeviceRow {
  id: string;
  student_id: string;
  device_label: string | null;
  status: "active" | "pending" | "revoked";
  first_seen_at: string;
  last_seen_at: string;
}

export interface LocationZoneRow {
  id: string;
  name: string;
  zone_type: "campus" | "classroom";
  latitude: number;
  longitude: number;
  radius_m: number;
  is_active: boolean;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  target_type: string | null;
  reason: string | null;
  created_at: string;
}

export interface SystemSettingRow {
  key: string;
  value: unknown;
  description: string | null;
}
