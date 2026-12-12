import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TempadClockLoader } from './src/components/TempadClockLoader';
import { ShellTabKey, TvaShell } from './src/components/TvaShell';
import {
  getAttendanceRecordsBySubject,
  getPreference,
  getSemesters,
  getSubjectById,
  getSubjectsBySession,
  setPreference,
  StoredSemester,
  StoredSubject,
} from './src/db/repository';
import { configureNotificationBehavior } from './src/notifications/scheduler';
import { NormalizedAttendanceRecord } from './src/portal/types';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LoginSyncScreen } from './src/screens/LoginSyncScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SubjectDetailScreen } from './src/screens/SubjectDetailScreen';
import { getSessionStatus } from './src/storage/secureSession';
import { COLORS } from './src/theme/tokens';

const SELECTED_SESSION_PREF = 'selected_session_id';

configureNotificationBehavior();

export default function App() {
  const [ready, setReady] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ShellTabKey>('dashboard');
  const [semesters, setSemesters] = useState<StoredSemester[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );
  const [subjects, setSubjects] = useState<StoredSubject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<StoredSubject | null>(
    null
  );
  const [selectedRecords, setSelectedRecords] = useState<
    NormalizedAttendanceRecord[]
  >([]);
  const [authenticatedToday, setAuthenticatedToday] = useState<boolean>(false);
  const [lastAuthAt, setLastAuthAt] = useState<string | null>(null);
  const [autoSyncRequestId, setAutoSyncRequestId] = useState<number>(0);

  const lastNotificationResponse = Notifications.useLastNotificationResponse();
  const handledNotificationIdRef = useRef<string | null>(null);

  const loadOfflineData = useCallback(async (preferredSessionId?: string) => {
    const [storedSemesters, savedPrefSession, authState] = await Promise.all([
      getSemesters(),
      getPreference(SELECTED_SESSION_PREF),
      getSessionStatus(),
    ]);

    setSemesters(storedSemesters);
    setAuthenticatedToday(authState.authenticatedToday);
    setLastAuthAt(authState.lastAuthAt);

    let targetId = preferredSessionId ?? savedPrefSession;
    if (
      !targetId ||
      !storedSemesters.some((s) => s.sessionId === targetId)
    ) {
      const evenSem = storedSemesters.find((s) =>
        s.sessionName.toUpperCase().includes('EVEN')
      );
      targetId =
        evenSem?.sessionId ?? storedSemesters[0]?.sessionId ?? null;
    }

    setSelectedSessionId(targetId);

    if (targetId) {
      const list = await getSubjectsBySession(targetId);
      setSubjects(list);
    } else {
      setSubjects([]);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await loadOfflineData();
      if (mounted) {
        setReady(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [loadOfflineData]);

  useEffect(() => {
    if (
      lastNotificationResponse &&
      lastNotificationResponse.actionIdentifier ===
        Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      const notifId = lastNotificationResponse.notification.request.identifier;
      if (handledNotificationIdRef.current !== notifId) {
        handledNotificationIdRef.current = notifId;
        setSelectedSubject(null);
        setActiveTab('login-sync');
        setAutoSyncRequestId((prev) => prev + 1);
      }
    }
  }, [lastNotificationResponse]);

  const handleSelectSemester = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    await setPreference(SELECTED_SESSION_PREF, sessionId);
    const list = await getSubjectsBySession(sessionId);
    setSubjects(list);
  };

  const handleSelectSubject = async (subjectId: string) => {
    const [subj, recs] = await Promise.all([
      getSubjectById(subjectId),
      getAttendanceRecordsBySubject(subjectId),
    ]);
    if (subj) {
      setSelectedSubject(subj);
      setSelectedRecords(recs);
    }
  };

  const handleSyncFinished = async (sessionId: string) => {
    await setPreference(SELECTED_SESSION_PREF, sessionId);
    await loadOfflineData(sessionId);
    setActiveTab('dashboard');
  };

  const handleSessionCleared = async () => {
    const authState = await getSessionStatus();
    setAuthenticatedToday(authState.authenticatedToday);
    setLastAuthAt(authState.lastAuthAt);
  };

  if (!ready) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" />
        <TvaShell activeTab="detail" statusText="BOOT">
          <View style={styles.loadingCenter}>
            <TempadClockLoader
              greeting="HOWDY!"
              message="INITIALIZING TEMPAD DATABASE..."
            />
          </View>
        </TvaShell>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <TvaShell
        activeTab={selectedSubject ? 'detail' : activeTab}
        statusText={authenticatedToday ? 'SYNCED' : 'CACHED'}
        disableScanlines={!selectedSubject && activeTab === 'login-sync'}
        onSelectTab={(tab) => {
          setSelectedSubject(null);
          setActiveTab(tab);
        }}
      >
        {selectedSubject ? (
          <SubjectDetailScreen
            subject={selectedSubject}
            records={selectedRecords}
            onBack={() => setSelectedSubject(null)}
          />
        ) : (
          <>
            {activeTab === 'dashboard' ? (
              <DashboardScreen
                semesters={semesters}
                selectedSessionId={selectedSessionId}
                subjects={subjects}
                onSelectSemester={handleSelectSemester}
                onSelectSubject={handleSelectSubject}
                onGoToSync={() => setActiveTab('login-sync')}
              />
            ) : null}

            {activeTab === 'login-sync' ? (
              <LoginSyncScreen
                semesters={semesters}
                selectedSessionId={selectedSessionId}
                authenticatedToday={authenticatedToday}
                autoSyncRequestId={autoSyncRequestId}
                onSyncFinished={handleSyncFinished}
              />
            ) : null}

            {activeTab === 'settings' ? (
              <SettingsScreen
                lastAuthAt={lastAuthAt}
                onSessionCleared={handleSessionCleared}
              />
            ) : null}
          </>
        )}
      </TvaShell>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.chassis,
    paddingTop:
      Platform.OS === 'android' ? NativeStatusBar.currentHeight ?? 24 : 0,
  },
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: COLORS.bg,
  },
});
