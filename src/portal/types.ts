export interface PortalSession {
  AS_SESSION_ID: string;
  AS_SES_PERIOD: string;
  AS_SESSION_NAME: string;
  AS_ACADEMIC_YR: string;
  AS_ACTIVE: string;
  AS_UD_ACTIVE: string;
}

export interface PortalEnrolledCourse {
  ASE_REGNO: string;
  ASE_MARKID: string;
  ASE_SESSIONID: string;
  ASL_COURSE_CODE: string;
  ASL_DEPT_CODE: string;
  ASL_BRANCH_CODE: string;
  ASL_STAFFID: string;
  AC_COURSE_TITLE: string;
  EM_NAME: string;
}

export interface GetEnrolledCoursesResponse {
  status: number;
  sessions: PortalSession[];
  selectedSessionId: string;
  enrolledCourses: PortalEnrolledCourse[];
}

export interface PortalAttendanceRecord {
  ASAR_REF_ID: string;
  ASAR_MARK_ID: string;
  ASAR_ATTENDANCE_STATUS: string; // "P" | "A" | etc.
  AC_DATE: string; // e.g., "09-DEC-26"
  AC_PERIOD: string; // e.g., "3"
  AC_STAFF_ID: string;
  AC_COURSE_CODE: string;
  AC_COURSE_TITLE: string;
  AC_CLASS_MODE: string; // e.g., "L"
  AC_LESSON_PLAN_REF_ID: string | null;
  AC_SPECIAL_CLASS: string;
  AC_LAB_BATCH: string;
  AC_REF_ID: string;
  AC_CLASS_TYPE: string; // e.g., "O"
  EM_NAME: string;
}

export interface GetStudentAttendanceResponse {
  status: number;
  sessionId: string;
  markId: string;
  studentId: string;
  courseCode: string;
  courseTitle: string;
  totalClasses: number;
  totalPresent: number;
  totalAbsent: number;
  totalML: number;
  totalOD: number;
  totalIN: number;
  attendancePerc: number;
  presentClasses: PortalAttendanceRecord[];
  absences: PortalAttendanceRecord[];
}

export interface NormalizedAttendanceRecord {
  refId: string;
  date: string;
  period: string;
  classMode: string;
  classType: string;
  status: string;
  facultyName: string;
}

export interface NormalizedSubjectAttendance {
  sessionId: string;
  markId: string;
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
  records: NormalizedAttendanceRecord[];
}
