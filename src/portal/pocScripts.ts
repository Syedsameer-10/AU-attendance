export const PORTAL_BASE_URL = 'https://www.auegov.ac.in';
export const COURSES_ENDPOINT =
  '/Student/LessonPlan/CourseStudio_Student/getEnrolledCourses';
export const ATTENDANCE_ENDPOINT =
  '/Student/LessonPlan/CourseStudio_Student/getStudentAttendance';

/**
 * Generates JavaScript to execute inside the authenticated WebView context.
 * Fetches enrolled courses for the active (or specified) session, then fetches
 * attendance for the first enrolled subject as a Phase 2 Proof of Concept.
 */
export function buildPocFetchScript(sessionId?: string): string {
  const safeSessionId = JSON.stringify(sessionId ?? '');
  return `
    (async function() {
      const post = (payload) => {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      };

      try {
        const courseBody = new URLSearchParams();
        const requestedSession = ${safeSessionId};
        if (requestedSession) {
          courseBody.append('session_id', requestedSession);
        }

        const coursesRes = await fetch('${COURSES_ENDPOINT}', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: courseBody.toString(),
          credentials: 'same-origin'
        });

        const coursesText = await coursesRes.text();
        let coursesJson = null;
        try {
          coursesJson = JSON.parse(coursesText);
        } catch (e) {
          post({
            type: 'POC_ERROR',
            code: 'AUTH_REQUIRED',
            message: 'Portal did not return JSON (session may not be authenticated yet).'
          });
          return;
        }

        if (!coursesRes.ok || !coursesJson || coursesJson.status !== 1) {
          post({
            type: 'POC_ERROR',
            code: 'AUTH_REQUIRED',
            message: 'Course list request failed or session expired.'
          });
          return;
        }

        const courses = Array.isArray(coursesJson.enrolledCourses)
          ? coursesJson.enrolledCourses
          : [];

        if (courses.length === 0) {
          post({
            type: 'POC_ERROR',
            code: 'NO_COURSES',
            message: 'No enrolled courses found for the selected session.'
          });
          return;
        }

        const firstCourse = courses[0];
        const attBody = new URLSearchParams({
          course_code: firstCourse.ASL_COURSE_CODE,
          markid: firstCourse.ASE_MARKID,
          empid: firstCourse.ASL_STAFFID,
          session_id: firstCourse.ASE_SESSIONID
        });

        const attRes = await fetch('${ATTENDANCE_ENDPOINT}', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: attBody.toString(),
          credentials: 'same-origin'
        });

        const attJson = await attRes.json();
        if (!attRes.ok || !attJson || attJson.status !== 1) {
          post({
            type: 'POC_ERROR',
            code: 'ATTENDANCE_FETCH_FAILED',
            message: 'Failed to retrieve attendance for ' + firstCourse.ASL_COURSE_CODE
          });
          return;
        }

        post({
          type: 'POC_SUCCESS',
          sessions: coursesJson.sessions || [],
          selectedSessionId: coursesJson.selectedSessionId || '',
          courseCount: courses.length,
          course: firstCourse,
          attendance: attJson
        });
      } catch (err) {
        post({
          type: 'POC_ERROR',
          code: 'UNEXPECTED_ERROR',
          message: err && err.message ? err.message : 'Unknown WebView fetch error'
        });
      }
    })();
    true;
  `;
}
