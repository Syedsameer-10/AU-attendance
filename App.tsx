import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TempadClockLoader } from './src/components/TempadClockLoader';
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
import { COLORS, MONO_FONT } from './src/theme/tokens';

type TabKey = 'dashboard' | 'login-sync' | 'settings';

const SELECTED_SESSION_PREF = 'selected_session_id';

configureNotificationBehavior();

export default function App() {
  const [ready, setReady] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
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
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar style="light" />
        <TempadClockLoader
          greeting="HOWDY!"
          message="INITIALIZING TEMPAD DATABASE..."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {selectedSubject ? (
        <SubjectDetailScreen
          subject={selectedSubject}
          records={selectedRecords}
          onBack={() => setSelectedSubject(null)}
        />
      ) : (
        <>
          <View style={styles.header}>
            <View style={styles.headerBrand}>
              <View style={styles.tvaBadge}>
                <Text style={styles.tvaBadgeText}>TVA</Text>
              </View>
              <Text style={styles.headerTitle}>TEMPAD // AU</Text>
            </View>
            <Text style={styles.headerSubtitle}>
              {authenticatedToday ? 'TIMELINE SYNCED' : 'OFFLINE CACHE'}
            </Text>
          </View>

          <View style={styles.body}>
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
          </View>

          <View style={styles.tabBar}>
            <Pressable
              style={styles.tabItem}
              onPress={() => setActiveTab('dashboard')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'dashboard' && styles.tabTextActive,
                ]}
              >
                Dashboard
              </Text>
            </Pressable>

            <Pressable
              style={styles.tabItem}
              onPress={() => setActiveTab('login-sync')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'login-sync' && styles.tabTextActive,
                ]}
              >
                Login & Sync
              </Text>
            </Pressable>

            <Pressable
              style={styles.tabItem}
              onPress={() => setActiveTab('settings')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'settings' && styles.tabTextActive,
                ]}
              >
                Settings
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tvaBadge: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tvaBadgeText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headerSubtitle: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  tabText: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.accent,
    fontWeight: '800',
  },
});
