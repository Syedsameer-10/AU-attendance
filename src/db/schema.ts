export const CREATE_TABLES_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS semesters (
  session_id TEXT PRIMARY KEY,
  academic_year TEXT NOT NULL,
  session_name TEXT NOT NULL,
  session_period TEXT NOT NULL,
  is_portal_active INTEGER NOT NULL DEFAULT 0,
  last_synced_at TEXT
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  mark_id TEXT NOT NULL,
  staff_id TEXT NOT NULL,
  course_code TEXT NOT NULL,
  course_title TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  total_classes INTEGER NOT NULL DEFAULT 0,
  total_present INTEGER NOT NULL DEFAULT 0,
  total_absent INTEGER NOT NULL DEFAULT 0,
  total_ml INTEGER NOT NULL DEFAULT 0,
  total_od INTEGER NOT NULL DEFAULT 0,
  total_in INTEGER NOT NULL DEFAULT 0,
  attendance_perc REAL NOT NULL DEFAULT 0,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  last_synced_at TEXT,
  last_error TEXT,
  FOREIGN KEY (session_id) REFERENCES semesters(session_id)
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  date_str TEXT NOT NULL,
  period TEXT NOT NULL,
  class_mode TEXT NOT NULL,
  class_type TEXT NOT NULL,
  status TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  FOREIGN KEY (subject_id) REFERENCES subjects(id)
);

CREATE INDEX IF NOT EXISTS idx_subjects_session ON subjects(session_id);
CREATE INDEX IF NOT EXISTS idx_records_subject ON attendance_records(subject_id);

CREATE TABLE IF NOT EXISTS app_preferences (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
