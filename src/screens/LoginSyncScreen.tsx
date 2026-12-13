import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import { TempadClockLoader } from '../components/TempadClockLoader';
import {
  ensureEnrolledSubjects,
  markSemesterSynced,
  markSubjectAttendanceFailure,
  saveSubjectAttendanceSuccess,
  StoredSemester,
  upsertSemesters,
} from '../db/repository';
import { normalizeStudentAttendance } from '../portal/parser';
import { PORTAL_BASE_URL } from '../portal/pocScripts';
import { buildFullSyncScript } from '../portal/syncScripts';
import {
  GetStudentAttendanceResponse,
  PortalEnrolledCourse,
  PortalSession,
} from '../portal/types';
import {
  clearAuthenticatedSession,
  recordAuthenticatedSession,
} from '../storage/secureSession';
import { COLORS, MONO_FONT } from '../theme/tokens';

type WebViewHandle = {
  injectJavaScript: (script: string) => void;
  reload: () => void;
};

const PortalWebView = WebView as unknown as React.ComponentType<
  Record<string, unknown> & { ref?: React.Ref<WebViewHandle> }
>;

type SyncMessage =
  | {
      type: 'SYNC_COURSES_LOADED';
      sessions: PortalSession[];
      selectedSessionId: string;
      enrolledCourses: PortalEnrolledCourse[];
    }
  | {
      type: 'SYNC_SUBJECT_RESULT';
      index: number;
      total: number;
      sessionId: string;
      course: PortalEnrolledCourse;
      ok: true;
      attendance: GetStudentAttendanceResponse;
    }
  | {
      type: 'SYNC_SUBJECT_RESULT';
      index: number;
      total: number;
      sessionId: string;
      course: PortalEnrolledCourse;
      ok: false;
      error: string;
    }
  | {
      type: 'SYNC_COMPLETE';
      sessionId: string;
      total: number;
      succeeded: number;
      failed: number;
    }
  | {
      type: 'SYNC_FATAL_ERROR';
      code: string;
      message: string;
    }
  | {
      type: 'PORTAL_AUTHENTICATED';
    };

const WATCH_LOGIN_COMPLETION_SCRIPT = `
  (function() {
    if (window.__auLoginWatcherAttached) return;
    window.__auLoginWatcherAttached = true;

    const notifyAuth = () => {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'PORTAL_AUTHENTICATED' }));
      }
    };

    const isLoginVisible = () => {
      return Boolean(document.getElementById('loginForm') || document.getElementById('inLoginBtnId'));
    };

    if (!isLoginVisible()) {
      notifyAuth();
      return;
    }

    const observer = new MutationObserver(() => {
      if (!isLoginVisible()) {
        observer.disconnect();
        notifyAuth();
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  })();
  true;
`;

interface LoginSyncScreenProps {
  semesters: StoredSemester[];
  selectedSessionId: string | null;
  authenticatedToday: boolean;
  autoSyncRequestId: number;
  onSyncFinished: (sessionId: string) => Promise<void>;
}

function isLoginLandingUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.pathname === '/' || parsed.pathname === '';
  } catch {
    return true;
  }
}

function isAuthenticatedPortalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.endsWith('auegov.ac.in') &&
      !isLoginLandingUrl(url)
    );
  } catch {
    return false;
  }
}

export function LoginSyncScreen({
  semesters,
  selectedSessionId,
  authenticatedToday,
  autoSyncRequestId,
  onSyncFinished,
}: LoginSyncScreenProps) {
  const webViewRef = useRef<WebViewHandle>(null);
  const webViewLoadedRef = useRef<boolean>(false);
  const pendingAutoSyncRef = useRef<boolean>(false);
  const waitingForPostLoginLoadRef = useRef<boolean>(false);
  const hasAutoSyncedRef = useRef<boolean>(false);
  const initialProbeDoneRef = useRef<boolean>(false);
  const lastHandledAutoSyncIdRef = useRef<number>(0);
  const latestUrlRef = useRef<string>(PORTAL_BASE_URL);

  const [currentUrl, setCurrentUrl] = useState<string>(PORTAL_BASE_URL);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);
  const [targetSessionId, setTargetSessionId] = useState<string | null>(
    selectedSessionId
  );

  const startSync = useCallback(() => {
    setStatusBanner(null);
    setSyncing(true);
    setProgressText('Connecting to Anna University portal...');
    const chosenId = targetSessionId ?? selectedSessionId ?? undefined;
    webViewRef.current?.injectJavaScript(buildFullSyncScript(chosenId, true));
  }, [selectedSessionId, targetSessionId]);

  useEffect(() => {
    if (
      autoSyncRequestId > 0 &&
      autoSyncRequestId !== lastHandledAutoSyncIdRef.current
    ) {
      lastHandledAutoSyncIdRef.current = autoSyncRequestId;
      pendingAutoSyncRef.current = true;
      initialProbeDoneRef.current = false;
      if (webViewLoadedRef.current && !syncing) {
        initialProbeDoneRef.current = true;
        startSync();
      }
    }
  }, [autoSyncRequestId, startSync, syncing]);

  const handleMessage = async (event: WebViewMessageEvent) => {
    let msg: SyncMessage;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (msg.type === 'PORTAL_AUTHENTICATED') {
      if (!hasAutoSyncedRef.current && !syncing) {
        hasAutoSyncedRef.current = true;
        pendingAutoSyncRef.current = false;
        startSync();
      }
      return;
    }

    if (msg.type === 'SYNC_COURSES_LOADED') {
      await upsertSemesters(msg.sessions);
      await ensureEnrolledSubjects(msg.selectedSessionId, msg.enrolledCourses);
      setTargetSessionId(msg.selectedSessionId);
      setProgressText(
        `Found ${msg.enrolledCourses.length} courses. Syncing attendance...`
      );
      return;
    }

    if (msg.type === 'SYNC_SUBJECT_RESULT') {
      setProgressText(
        `Syncing ${msg.index} / ${msg.total}: ${msg.course.ASL_COURSE_CODE}`
      );
      if (msg.ok) {
        const snapshot = normalizeStudentAttendance(
          msg.attendance,
          msg.course.EM_NAME
        );
        await saveSubjectAttendanceSuccess(
          msg.sessionId,
          msg.course,
          snapshot,
          new Date().toISOString()
        );
      } else {
        await markSubjectAttendanceFailure(
          msg.sessionId,
          msg.course,
          msg.error
        );
      }
      return;
    }

    if (msg.type === 'SYNC_COMPLETE') {
      pendingAutoSyncRef.current = false;
      const nowIso = new Date().toISOString();
      await markSemesterSynced(msg.sessionId, nowIso);
      await recordAuthenticatedSession();
      setSyncing(false);
      setProgressText(null);
      setStatusBanner({
        kind: msg.failed > 0 ? 'info' : 'success',
        text:
          msg.failed > 0
            ? `Synced ${msg.succeeded}/${msg.total} subjects (${msg.failed} failed; previous data preserved).`
            : `All ${msg.succeeded} subjects synced successfully.`,
      });
      await onSyncFinished(msg.sessionId);
      return;
    }

    if (msg.type === 'SYNC_FATAL_ERROR') {
      setSyncing(false);
      setProgressText(null);
      waitingForPostLoginLoadRef.current = false;
      if (msg.code === 'AUTH_REQUIRED') {
        hasAutoSyncedRef.current = false;
        await clearAuthenticatedSession();
        if (pendingAutoSyncRef.current) {
          setStatusBanner({
            kind: 'info',
            text: 'Please sign in below (including CAPTCHA). Attendance will sync automatically once logged in.',
          });
          return;
        }
      } else {
        pendingAutoSyncRef.current = false;
      }
      setStatusBanner({
        kind: 'error',
        text: msg.message,
      });
    }
  };

  const activeTarget = targetSessionId ?? selectedSessionId;

  return (
    <View style={styles.container}>
      <View style={styles.controlPanel}>
        <View style={styles.authRow}>
          <View
            style={[
              styles.authDot,
              authenticatedToday ? styles.dotGreen : styles.dotAmber,
            ]}
          />
          <Text style={styles.authText}>
            {authenticatedToday
              ? 'Authenticated today · Sign in or tap Sync'
              : 'Sign in below (including CAPTCHA) · Sync starts automatically'}
          </Text>
        </View>

        {semesters.length > 0 ? (
          <View style={styles.semRow}>
            {semesters.map((sem) => {
              const active = sem.sessionId === activeTarget;
              return (
                <Pressable
                  key={sem.sessionId}
                  style={[styles.semChip, active && styles.semChipActive]}
                  onPress={() => setTargetSessionId(sem.sessionId)}
                  disabled={syncing}
                >
                  <Text
                    style={[
                      styles.semChipText,
                      active && styles.semChipTextActive,
                    ]}
                  >
                    {sem.sessionName} ({sem.academicYear})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View style={styles.buttonRow}>
          <Pressable
            style={[styles.syncBtn, syncing && styles.disabledBtn]}
            disabled={syncing}
            onPress={startSync}
          >
            {syncing ? (
              <ActivityIndicator color={COLORS.safe} size="small" />
            ) : (
              <Text style={styles.syncBtnText}>[ SYNC ATTENDANCE ]</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.reloadBtn}
            disabled={syncing}
            onPress={() => webViewRef.current?.reload()}
          >
            <Text style={styles.reloadBtnText}>RELOAD</Text>
          </Pressable>
        </View>

        {progressText ? (
          <Text style={styles.progressText}>{progressText}</Text>
        ) : null}

        {statusBanner ? (
          <View
            style={[
              styles.banner,
              statusBanner.kind === 'error'
                ? styles.bannerError
                : statusBanner.kind === 'success'
                ? styles.bannerSuccess
                : styles.bannerInfo,
            ]}
          >
            <Text style={styles.bannerText}>{statusBanner.text}</Text>
          </View>
        ) : null}

        <Text style={styles.urlText} numberOfLines={1}>
          {currentUrl}
        </Text>
      </View>

      <View style={styles.webViewBox}>
        <PortalWebView
          ref={webViewRef}
          source={{ uri: PORTAL_BASE_URL }}
          onNavigationStateChange={(nav: WebViewNavigation) => {
            latestUrlRef.current = nav.url;
            setCurrentUrl(nav.url);
            if (isAuthenticatedPortalUrl(nav.url) && !hasAutoSyncedRef.current) {
              waitingForPostLoginLoadRef.current = true;
              setSyncing(true);
              setProgressText('Authenticated! Syncing attendance...');
            }
          }}
          onLoadEnd={() => {
            webViewLoadedRef.current = true;
            if (waitingForPostLoginLoadRef.current) {
              waitingForPostLoginLoadRef.current = false;
              hasAutoSyncedRef.current = true;
              pendingAutoSyncRef.current = false;
              startSync();
              return;
            }
            if (pendingAutoSyncRef.current && !syncing) {
              if (isAuthenticatedPortalUrl(latestUrlRef.current)) {
                hasAutoSyncedRef.current = true;
                pendingAutoSyncRef.current = false;
                startSync();
                return;
              }
              if (autoSyncRequestId > 0 && !initialProbeDoneRef.current) {
                initialProbeDoneRef.current = true;
                startSync();
                return;
              }
            }
            if (
              isLoginLandingUrl(latestUrlRef.current) &&
              !hasAutoSyncedRef.current &&
              !syncing
            ) {
              webViewRef.current?.injectJavaScript(
                WATCH_LOGIN_COMPLETION_SCRIPT
              );
            }
          }}
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
        />

        {syncing ? (
          <View style={styles.syncOverlay}>
            <TempadClockLoader
              greeting="HOWDY!"
              message={progressText ?? 'SYNCING TIMELINE...'}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  controlPanel: {
    padding: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: 8,
  },
  authRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotGreen: {
    backgroundColor: COLORS.safe,
  },
  dotAmber: {
    backgroundColor: COLORS.warning,
  },
  authText: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    flex: 1,
  },
  semRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  semChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  semChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.textPrimary,
  },
  semChipText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  semChipTextActive: {
    color: COLORS.bg,
    fontWeight: '900',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  syncBtn: {
    flex: 1,
    backgroundColor: COLORS.safeBg,
    borderWidth: 1.5,
    borderColor: COLORS.safe,
    paddingVertical: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  syncBtnText: {
    color: COLORS.safe,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  reloadBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 4,
    justifyContent: 'center',
  },
  reloadBtnText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
  },
  progressText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
  banner: {
    padding: 9,
    borderRadius: 4,
    borderWidth: 1,
  },
  bannerError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.danger,
  },
  bannerSuccess: {
    backgroundColor: COLORS.safeBg,
    borderColor: COLORS.safe,
  },
  bannerInfo: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warning,
  },
  bannerText: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 11,
  },
  urlText: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
  },
  webViewBox: {
    flex: 1,
    position: 'relative',
  },
  syncOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
