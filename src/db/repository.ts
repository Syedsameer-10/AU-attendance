import { getDb } from './client';
import {
  NormalizedAttendanceRecord,
  NormalizedSubjectAttendance,
  PortalEnrolledCourse,
  PortalSession,
} from '../portal/types';

export interface StoredSemester {
  sessionId: string;
  academicYear: string;
  sessionName: string;
  sessionPeriod: string;
  isPortalActive: boolean;
  lastSyncedAt: string | null;
}

export type SubjectSyncStatus = 'success' | 'failed' | 'pending';

export interface StoredSubject {
  id: string;
  sessionId: string;
  markId: string;
  staffId: string;
  courseCode: string;
  courseTitle: string;
  facultyName: string;
  totalClasses: number;
  totalPresent: number;
  totalAbsent: number;
  totalML: number;
  totalOD: number;
  totalIN: number;
  attendancePerc: number;
  syncStatus: SubjectSyncStatus;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export function buildSubjectId(
  sessionId: string,
  courseCode: string,
  markId: string
): string {
  return `${sessionId}:${courseCode}:${markId}`;
}

export async function upsertSemesters(sessions: PortalSession[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const s of sessions) {
      await db.runAsync(
        `INSERT INTO semesters (session_id, academic_year, session_name, session_period, is_portal_active)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(session_id) DO UPDATE SET
           academic_year = excluded.academic_year,
           session_name = excluded.session_name,
           session_period = excluded.session_period,
           is_portal_active = excluded.is_portal_active`,
        [
          s.AS_SESSION_ID,
          s.AS_ACADEMIC_YR,
          s.AS_SESSION_NAME,
          s.AS_SES_PERIOD,
          s.AS_ACTIVE === '1' ? 1 : 0,
        ]
      );
    }
  });
}

export async function markSemesterSynced(
  sessionId: string,
  syncedAtIso: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE semesters SET last_synced_at = ? WHERE session_id = ?`,
    [syncedAtIso, sessionId]
  );
}

export async function getSemesters(): Promise<StoredSemester[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    session_id: string;
    academic_year: string;
    session_name: string;
    session_period: string;
    is_portal_active: number;
    last_synced_at: string | null;
  }>(
    `SELECT session_id, academic_year, session_name, session_period, is_portal_active, last_synced_at
     FROM semesters
     ORDER BY CAST(session_id AS INTEGER) DESC`
  );

  return rows.map((r) => ({
    sessionId: r.session_id,
    academicYear: r.academic_year,
    sessionName: r.session_name,
    sessionPeriod: r.session_period,
    isPortalActive: r.is_portal_active === 1,
    lastSyncedAt: r.last_synced_at,
  }));
}

export async function ensureEnrolledSubjects(
  sessionId: string,
  courses: PortalEnrolledCourse[]
): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const c of courses) {
      const id = buildSubjectId(sessionId, c.ASL_COURSE_CODE, c.ASE_MARKID);
      await db.runAsync(
        `INSERT INTO subjects (
           id, session_id, mark_id, staff_id, course_code, course_title, faculty_name, sync_status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
         ON CONFLICT(id) DO UPDATE SET
           staff_id = excluded.staff_id,
           course_title = excluded.course_title,
           faculty_name = excluded.faculty_name`,
        [
          id,
          sessionId,
          c.ASE_MARKID,
          c.ASL_STAFFID,
          c.ASL_COURSE_CODE,
          c.AC_COURSE_TITLE,
          c.EM_NAME,
        ]
      );
    }
  });
}

export async function saveSubjectAttendanceSuccess(
  sessionId: string,
  course: PortalEnrolledCourse,
  snapshot: NormalizedSubjectAttendance,
  syncedAtIso: string
): Promise<void> {
  const db = await getDb();
  const subjectId = buildSubjectId(
    sessionId,
    course.ASL_COURSE_CODE,
    course.ASE_MARKID
  );

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO subjects (
         id, session_id, mark_id, staff_id, course_code, course_title, faculty_name,
         total_classes, total_present, total_absent, total_ml, total_od, total_in,
         attendance_perc, sync_status, last_synced_at, last_error
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'success', ?, NULL)
       ON CONFLICT(id) DO UPDATE SET
         staff_id = excluded.staff_id,
         course_title = excluded.course_title,
         faculty_name = excluded.faculty_name,
         total_classes = excluded.total_classes,
         total_present = excluded.total_present,
         total_absent = excluded.total_absent,
         total_ml = excluded.total_ml,
         total_od = excluded.total_od,
         total_in = excluded.total_in,
         attendance_perc = excluded.attendance_perc,
         sync_status = 'success',
         last_synced_at = excluded.last_synced_at,
         last_error = NULL`,
      [
        subjectId,
        sessionId,
        course.ASE_MARKID,
        course.ASL_STAFFID,
        course.ASL_COURSE_CODE,
        snapshot.courseTitle || course.AC_COURSE_TITLE,
        snapshot.facultyName || course.EM_NAME,
        snapshot.totalClasses,
        snapshot.totalPresent,
        snapshot.totalAbsent,
        snapshot.totalML,
        snapshot.totalOD,
        snapshot.totalIN,
        snapshot.attendancePerc,
        syncedAtIso,
      ]
    );

    await db.runAsync(`DELETE FROM attendance_records WHERE subject_id = ?`, [
      subjectId,
    ]);

    for (let i = 0; i < snapshot.records.length; i++) {
      const rec = snapshot.records[i];
      const recId = `${subjectId}:${rec.refId || `${rec.date}_${rec.period}_${i}`}`;
      await db.runAsync(
        `INSERT OR REPLACE INTO attendance_records (
           id, subject_id, session_id, ref_id, date_str, period, class_mode, class_type, status, faculty_name
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          recId,
          subjectId,
          sessionId,
          rec.refId,
          rec.date,
          rec.period,
          rec.classMode,
          rec.classType,
          rec.status,
          rec.facultyName,
        ]
      );
    }
  });
}

export async function markSubjectAttendanceFailure(
  sessionId: string,
  course: PortalEnrolledCourse,
  errorMessage: string
): Promise<void> {
  const db = await getDb();
  const subjectId = buildSubjectId(
    sessionId,
    course.ASL_COURSE_CODE,
    course.ASE_MARKID
  );

  // Never overwrite previous valid attendance counts, percentage, last_synced_at, or records.
  await db.runAsync(
    `INSERT INTO subjects (
       id, session_id, mark_id, staff_id, course_code, course_title, faculty_name, sync_status, last_error
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 'failed', ?)
     ON CONFLICT(id) DO UPDATE SET
       sync_status = 'failed',
       last_error = excluded.last_error`,
    [
      subjectId,
      sessionId,
      course.ASE_MARKID,
      course.ASL_STAFFID,
      course.ASL_COURSE_CODE,
      course.AC_COURSE_TITLE,
      course.EM_NAME,
      errorMessage,
    ]
  );
}

export async function getSubjectsBySession(
  sessionId: string
): Promise<StoredSubject[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string;
    session_id: string;
    mark_id: string;
    staff_id: string;
    course_code: string;
    course_title: string;
    faculty_name: string;
    total_classes: number;
    total_present: number;
    total_absent: number;
    total_ml: number;
    total_od: number;
    total_in: number;
    attendance_perc: number;
    sync_status: SubjectSyncStatus;
    last_synced_at: string | null;
    last_error: string | null;
  }>(
    `SELECT * FROM subjects WHERE session_id = ? ORDER BY course_title ASC`,
    [sessionId]
  );

  return rows.map((r) => ({
    id: r.id,
    sessionId: r.session_id,
    markId: r.mark_id,
    staffId: r.staff_id,
    courseCode: r.course_code,
    courseTitle: r.course_title,
    facultyName: r.faculty_name,
    totalClasses: r.total_classes,
    totalPresent: r.total_present,
    totalAbsent: r.total_absent,
    totalML: r.total_ml,
    totalOD: r.total_od,
    totalIN: r.total_in,
    attendancePerc: r.attendance_perc,
    syncStatus: r.sync_status,
    lastSyncedAt: r.last_synced_at,
    lastError: r.last_error,
  }));
}

export async function getSubjectById(
  subjectId: string
): Promise<StoredSubject | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{
    id: string;
    session_id: string;
    mark_id: string;
    staff_id: string;
    course_code: string;
    course_title: string;
    faculty_name: string;
    total_classes: number;
    total_present: number;
    total_absent: number;
    total_ml: number;
    total_od: number;
    total_in: number;
    attendance_perc: number;
    sync_status: SubjectSyncStatus;
    last_synced_at: string | null;
    last_error: string | null;
  }>(`SELECT * FROM subjects WHERE id = ?`, [subjectId]);

  if (!r) return null;

  return {
    id: r.id,
    sessionId: r.session_id,
    markId: r.mark_id,
    staffId: r.staff_id,
    courseCode: r.course_code,
    courseTitle: r.course_title,
    facultyName: r.faculty_name,
    totalClasses: r.total_classes,
    totalPresent: r.total_present,
    totalAbsent: r.total_absent,
    totalML: r.total_ml,
    totalOD: r.total_od,
    totalIN: r.total_in,
    attendancePerc: r.attendance_perc,
    syncStatus: r.sync_status,
    lastSyncedAt: r.last_synced_at,
    lastError: r.last_error,
  };
}

export async function getAttendanceRecordsBySubject(
  subjectId: string
): Promise<NormalizedAttendanceRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    ref_id: string;
    date_str: string;
    period: string;
    class_mode: string;
    class_type: string;
    status: string;
    faculty_name: string;
  }>(
    `SELECT ref_id, date_str, period, class_mode, class_type, status, faculty_name
     FROM attendance_records
     WHERE subject_id = ?`,
    [subjectId]
  );

  return rows.map((r) => ({
    refId: r.ref_id,
    date: r.date_str,
    period: r.period,
    classMode: r.class_mode,
    classType: r.class_type,
    status: r.status,
    facultyName: r.faculty_name,
  }));
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM app_preferences WHERE key = ?`,
    [key]
  );
  return row ? row.value : null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO app_preferences (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}
