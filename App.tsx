import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import { normalizeStudentAttendance } from './src/portal/parser';
import { buildPocFetchScript, PORTAL_BASE_URL } from './src/portal/pocScripts';
import {
  GetStudentAttendanceResponse,
  NormalizedSubjectAttendance,
  PortalEnrolledCourse,
  PortalSession,
} from './src/portal/types';

type PocMessage =
  | {
      type: 'POC_SUCCESS';
      sessions: PortalSession[];
      selectedSessionId: string;
      courseCount: number;
      course: PortalEnrolledCourse;
      attendance: GetStudentAttendanceResponse;
    }
  | {
      type: 'POC_ERROR';
      code: string;
      message: string;
    };

type WebViewHandle = {
  injectJavaScript: (script: string) => void;
};

const PortalWebView = WebView as unknown as React.ComponentType<
  Record<string, unknown> & { ref?: React.Ref<WebViewHandle> }
>;

export default function App() {
  const webViewRef = useRef<WebViewHandle>(null);

  const [currentUrl, setCurrentUrl] = useState<string>(PORTAL_BASE_URL);
  const [showWebView, setShowWebView] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<PortalSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [courseCount, setCourseCount] = useState<number>(0);
  const [subject, setSubject] = useState<NormalizedSubjectAttendance | null>(
    null
  );

  const runPocFetch = (sessionId?: string) => {
    setError(null);
    setLoading(true);
    webViewRef.current?.injectJavaScript(buildPocFetchScript(sessionId));
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    setLoading(false);
    try {
      const payload: PocMessage = JSON.parse(event.nativeEvent.data);
      if (payload.type === 'POC_ERROR') {
        setError(payload.message);
        if (payload.code === 'AUTH_REQUIRED') {
          setShowWebView(true);
        }
        return;
      }

      if (payload.type === 'POC_SUCCESS') {
        const normalized = normalizeStudentAttendance(
          payload.attendance,
          payload.course.EM_NAME
        );
        setSessions(payload.sessions);
        setSelectedSessionId(payload.selectedSessionId);
        setCourseCount(payload.courseCount);
        setSubject(normalized);
        setShowWebView(false);
      }
    } catch {
      setError('Failed to parse response from WebView.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>AU Attendance — Phase 2 PoC</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            Portal: {currentUrl}
          </Text>
        </View>
        <Pressable
          style={styles.toggleButton}
          onPress={() => setShowWebView((prev) => !prev)}
        >
          <Text style={styles.toggleButtonText}>
            {showWebView ? 'View Result' : 'Show Login'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.actionBar}>
        <Pressable
          style={[styles.primaryButton, loading && styles.disabledButton]}
          disabled={loading}
          onPress={() => runPocFetch(selectedSessionId || undefined)}
        >
          {loading ? (
            <ActivityIndicator color="#0B1120" size="small" />
          ) : (
            <Text style={styles.primaryButtonText}>
              Fetch 1 Subject Attendance (PoC)
            </Text>
          )}
        </Pressable>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Keep WebView mounted so its authenticated cookie jar stays alive */}
      <View style={[styles.webViewWrapper, !showWebView && styles.hidden]}>
        <PortalWebView
          ref={webViewRef}
          source={{ uri: PORTAL_BASE_URL }}
          onNavigationStateChange={(navState: WebViewNavigation) =>
            setCurrentUrl(navState.url)
          }
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
        />
      </View>

      {!showWebView ? (
        <ScrollView style={styles.resultScroll} contentContainerStyle={styles.resultContent}>
          {sessions.length > 0 ? (
            <View style={styles.sessionRow}>
              {sessions.map((s) => {
                const active = s.AS_SESSION_ID === selectedSessionId;
                return (
                  <Pressable
                    key={s.AS_SESSION_ID}
                    style={[styles.sessionChip, active && styles.sessionChipActive]}
                    onPress={() => runPocFetch(s.AS_SESSION_ID)}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        active && styles.sessionChipTextActive,
                      ]}
                    >
                      {s.AS_ACADEMIC_YR} · {s.AS_SESSION_NAME}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {subject ? (
            <View style={styles.card}>
              <Text style={styles.metaText}>
                Session {subject.sessionId} · {courseCount} enrolled courses found (showing 1st)
              </Text>
              <Text style={styles.courseCode}>{subject.courseCode}</Text>
              <Text style={styles.courseTitle}>{subject.courseTitle}</Text>
              {subject.facultyName ? (
                <Text style={styles.facultyText}>Faculty: {subject.facultyName}</Text>
              ) : null}

              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>ATTENDANCE</Text>
                  <Text
                    style={[
                      styles.statValue,
                      subject.attendancePerc >= 75 ? styles.safeText : styles.dangerText,
                    ]}
                  >
                    {subject.attendancePerc}%
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>TOTAL</Text>
                  <Text style={styles.statValue}>{subject.totalClasses}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>PRESENT</Text>
                  <Text style={styles.statValue}>{subject.totalPresent}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>ABSENT</Text>
                  <Text style={styles.statValue}>{subject.totalAbsent}</Text>
                </View>
              </View>

              <Text style={styles.extraCounts}>
                OD: {subject.totalOD}  ·  ML: {subject.totalML}  ·  Intern: {subject.totalIN}
              </Text>

              <Text style={styles.sectionHeading}>
                Date & Period Records ({subject.records.length})
              </Text>
              {subject.records.length === 0 ? (
                <Text style={styles.emptyText}>No class records returned yet.</Text>
              ) : (
                subject.records.map((rec) => {
                  const isPresent = rec.status === 'P';
                  return (
                    <View key={`${rec.refId}-${rec.date}-${rec.period}`} style={styles.recordRow}>
                      <View>
                        <Text style={styles.recordDate}>{rec.date}</Text>
                        <Text style={styles.recordMeta}>
                          Period {rec.period} · Mode {rec.classMode || '-'}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.recordStatus,
                          isPresent ? styles.safeText : styles.dangerText,
                        ]}
                      >
                        {isPresent ? 'Present' : rec.status === 'A' ? 'Absent' : rec.status}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.emptyText}>
                Log in to the Anna University portal first, then tap "Fetch 1 Subject Attendance (PoC)".
              </Text>
            </View>
          )}
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12,
    maxWidth: 230,
    marginTop: 2,
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },
  toggleButtonText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  actionBar: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  primaryButton: {
    backgroundColor: '#38BDF8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#0B1120',
    fontSize: 14,
    fontWeight: '700',
  },
  errorBox: {
    margin: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#3F1D2B',
    borderWidth: 1,
    borderColor: '#F43F5E',
  },
  errorText: {
    color: '#FDA4AF',
    fontSize: 13,
  },
  webViewWrapper: {
    flex: 1,
  },
  hidden: {
    height: 0,
    width: 0,
    flex: 0,
    opacity: 0,
  },
  resultScroll: {
    flex: 1,
  },
  resultContent: {
    padding: 16,
    gap: 12,
  },
  sessionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sessionChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },
  sessionChipActive: {
    backgroundColor: '#0284C7',
  },
  sessionChipText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  sessionChipTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  metaText: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 8,
  },
  courseCode: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
  },
  courseTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  facultyText: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  safeText: {
    color: '#34D399',
  },
  dangerText: {
    color: '#F87171',
  },
  extraCounts: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 12,
  },
  sectionHeading: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  recordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#1F2937',
  },
  recordDate: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  recordMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  recordStatus: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 13,
  },
});
