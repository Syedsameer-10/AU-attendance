import { ATTENDANCE_ENDPOINT, COURSES_ENDPOINT } from './pocScripts';

/**
 * Generates JavaScript to execute inside the authenticated WebView context.
 * Discovers sessions + enrolled courses (preferring EVEN SEM if no sessionId is
 * specified and EVEN SEM is available), then sequentially fetches attendance
 * for every enrolled course and streams each result back to React Native.
 */
export function buildFullSyncScript(
  requestedSessionId?: string,
  preferEvenSem = true
): string {
  const safeSessionId = JSON.stringify(requestedSessionId ?? '');
  const safePreferEven = JSON.stringify(preferEvenSem);

  return `
    (async function() {
      const post = (payload) => {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      };

      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

      async function fetchCourses(sessionId) {
        const body = new URLSearchParams();
        if (sessionId) {
          body.append('session_id', sessionId);
        }
        const res = await fetch('${COURSES_ENDPOINT}', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: body.toString(),
          credentials: 'same-origin'
        });

        const text = await res.text();
        let json = null;
        try {
          json = JSON.parse(text);
        } catch (e) {
          throw { code: 'AUTH_REQUIRED', message: 'Session expired or not logged in.' };
        }
        if (!res.ok || !json || json.status !== 1) {
          throw { code: 'AUTH_REQUIRED', message: 'Unable to load enrolled courses. Please log in again.' };
        }
        return json;
      }

      try {
        let targetSessionId = ${safeSessionId};
        let coursesJson = await fetchCourses(targetSessionId);

        const sessions = Array.isArray(coursesJson.sessions) ? coursesJson.sessions : [];

        // If no specific session was requested and caller prefers EVEN SEM, switch to EVEN SEM if present
        if (!targetSessionId && ${safePreferEven} && sessions.length > 0) {
          const evenSem = sessions.find((s) =>
            String(s.AS_SESSION_NAME || '').toUpperCase().includes('EVEN')
          );
          if (evenSem && evenSem.AS_SESSION_ID !== coursesJson.selectedSessionId) {
            targetSessionId = evenSem.AS_SESSION_ID;
            coursesJson = await fetchCourses(targetSessionId);
          }
        }

        const activeSessionId = String(coursesJson.selectedSessionId || targetSessionId || '');
        const enrolledCourses = Array.isArray(coursesJson.enrolledCourses)
          ? coursesJson.enrolledCourses
          : [];

        post({
          type: 'SYNC_COURSES_LOADED',
          sessions: sessions,
          selectedSessionId: activeSessionId,
          enrolledCourses: enrolledCourses
        });

        let succeeded = 0;
        let failed = 0;

        for (let i = 0; i < enrolledCourses.length; i++) {
          const course = enrolledCourses[i];
          try {
            const attBody = new URLSearchParams({
              course_code: course.ASL_COURSE_CODE,
              markid: course.ASE_MARKID,
              empid: course.ASL_STAFFID,
              session_id: course.ASE_SESSIONID || activeSessionId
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

            const attText = await attRes.text();
            let attJson = null;
            try {
              attJson = JSON.parse(attText);
            } catch (parseErr) {
              throw new Error('Invalid JSON response (session may have expired).');
            }

            if (!attRes.ok || !attJson || attJson.status !== 1) {
              throw new Error('Portal returned status ' + (attJson ? attJson.status : attRes.status));
            }

            succeeded++;
            post({
              type: 'SYNC_SUBJECT_RESULT',
              index: i + 1,
              total: enrolledCourses.length,
              sessionId: activeSessionId,
              course: course,
              ok: true,
              attendance: attJson
            });
          } catch (courseErr) {
            failed++;
            post({
              type: 'SYNC_SUBJECT_RESULT',
              index: i + 1,
              total: enrolledCourses.length,
              sessionId: activeSessionId,
              course: course,
              ok: false,
              error: courseErr && courseErr.message ? courseErr.message : 'Subject sync failed'
            });
          }

          if (i < enrolledCourses.length - 1) {
            await sleep(120);
          }
        }

        post({
          type: 'SYNC_COMPLETE',
          sessionId: activeSessionId,
          total: enrolledCourses.length,
          succeeded: succeeded,
          failed: failed
        });
      } catch (err) {
        post({
          type: 'SYNC_FATAL_ERROR',
          code: err && err.code ? err.code : 'SYNC_ERROR',
          message: err && err.message ? err.message : 'Synchronisation failed.'
        });
      }
    })();
    true;
  `;
}
