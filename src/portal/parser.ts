import {
  GetStudentAttendanceResponse,
  NormalizedAttendanceRecord,
  NormalizedSubjectAttendance,
  PortalAttendanceRecord,
} from './types';

function mapRecord(raw: PortalAttendanceRecord): NormalizedAttendanceRecord {
  return {
    refId: String(raw.ASAR_REF_ID ?? raw.AC_REF_ID ?? ''),
    date: raw.AC_DATE ?? '',
    period: String(raw.AC_PERIOD ?? ''),
    classMode: raw.AC_CLASS_MODE ?? '',
    classType: raw.AC_CLASS_TYPE ?? '',
    status: raw.ASAR_ATTENDANCE_STATUS ?? '',
    facultyName: raw.EM_NAME ?? '',
  };
}

export function normalizeStudentAttendance(
  raw: GetStudentAttendanceResponse,
  fallbackFacultyName = ''
): NormalizedSubjectAttendance {
  const present = Array.isArray(raw.presentClasses) ? raw.presentClasses : [];
  const absences = Array.isArray(raw.absences) ? raw.absences : [];

  const records = [...present, ...absences].map(mapRecord);

  // Preserve most recent dates first when comparable, fallback to period order
  records.sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return Number(a.period) - Number(b.period);
  });

  const facultyName =
    records.find((r) => r.facultyName)?.facultyName ?? fallbackFacultyName;

  return {
    sessionId: String(raw.sessionId ?? ''),
    markId: String(raw.markId ?? ''),
    courseCode: raw.courseCode ?? '',
    courseTitle: raw.courseTitle ?? '',
    facultyName,
    totalClasses: Number(raw.totalClasses ?? 0),
    totalPresent: Number(raw.totalPresent ?? 0),
    totalAbsent: Number(raw.totalAbsent ?? 0),
    totalML: Number(raw.totalML ?? 0),
    totalOD: Number(raw.totalOD ?? 0),
    totalIN: Number(raw.totalIN ?? 0),
    attendancePerc: Number(raw.attendancePerc ?? 0),
    records,
  };
}
