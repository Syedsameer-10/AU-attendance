import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StoredSemester, StoredSubject } from '../db/repository';
import { COLORS, MONO_FONT } from '../theme/tokens';
import { formatSyncTimestamp } from '../utils/formatters';

interface DashboardScreenProps {
  semesters: StoredSemester[];
  selectedSessionId: string | null;
  subjects: StoredSubject[];
  onSelectSemester: (sessionId: string) => void;
  onSelectSubject: (subjectId: string) => void;
  onGoToSync: () => void;
}

export function DashboardScreen({
  semesters,
  selectedSessionId,
  subjects,
  onSelectSemester,
  onSelectSubject,
  onGoToSync,
}: DashboardScreenProps) {
  const activeSemester = semesters.find(
    (s) => s.sessionId === selectedSessionId
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topPanel}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.tvaEyebrow}>TVA // SUBJECT MONITOR</Text>
            <Text style={styles.heading}>TIMELINE BRANCHES</Text>
            <Text style={styles.syncTime}>
              LAST SYNC: {formatSyncTimestamp(activeSemester?.lastSyncedAt ?? null)}
            </Text>
          </View>
          <Pressable style={styles.syncButton} onPress={onGoToSync}>
            <Text style={styles.syncButtonText}>SYNC</Text>
          </Pressable>
        </View>
      </View>

      {semesters.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.semesterRow}
        >
          {semesters.map((sem) => {
            const isActive = sem.sessionId === selectedSessionId;
            return (
              <Pressable
                key={sem.sessionId}
                style={[styles.semChip, isActive && styles.semChipActive]}
                onPress={() => onSelectSemester(sem.sessionId)}
              >
                <Text
                  style={[
                    styles.semChipText,
                    isActive && styles.semChipTextActive,
                  ]}
                >
                  {sem.academicYear} · {sem.sessionName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {subjects.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>NO TIMELINE DATA DETECTED</Text>
          <Text style={styles.emptyDesc}>
            Open Login & Sync to authenticate on the Anna University portal and
            load your subject-wise attendance records.
          </Text>
          <Pressable style={styles.emptyBtn} onPress={onGoToSync}>
            <Text style={styles.emptyBtnText}>OPEN LOGIN & SYNC</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          {subjects.map((subj) => {
            const isSafe = subj.attendancePerc >= 75;
            const hasFailed = subj.syncStatus === 'failed';
            const neverSynced = subj.lastSyncedAt === null;

            return (
              <Pressable
                key={subj.id}
                style={[
                  styles.card,
                  !neverSynced && !isSafe && styles.cardNexus,
                  hasFailed && styles.cardFailed,
                ]}
                onPress={() => onSelectSubject(subj.id)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleWrap}>
                    <View style={styles.codeRow}>
                      <Text style={styles.courseCode}>{subj.courseCode}</Text>
                      {!neverSynced && !isSafe ? (
                        <View style={styles.nexusBadge}>
                          <Text style={styles.nexusBadgeText}>NEXUS &lt; 75%</Text>
                        </View>
                      ) : null}
                      {hasFailed ? (
                        <View style={styles.failedBadge}>
                          <Text style={styles.failedBadgeText}>
                            {neverSynced ? 'SYNC FAILED' : 'STALE DATA'}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.courseTitle} numberOfLines={2}>
                      {subj.courseTitle}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.percPill,
                      neverSynced
                        ? styles.percPillNeutral
                        : isSafe
                        ? styles.percPillSafe
                        : styles.percPillDanger,
                    ]}
                  >
                    <Text
                      style={[
                        styles.percText,
                        neverSynced
                          ? styles.percTextNeutral
                          : isSafe
                          ? styles.safeText
                          : styles.dangerText,
                      ]}
                    >
                      {neverSynced ? '--' : `${subj.attendancePerc}%`}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.statText}>
                    P: <Text style={styles.statStrong}>{subj.totalPresent}</Text>
                    {'  ·  '}
                    A: <Text style={styles.statStrong}>{subj.totalAbsent}</Text>
                    {'  ·  '}
                    TOTAL: <Text style={styles.statStrong}>{subj.totalClasses}</Text>
                  </Text>
                  <Text style={styles.chevron}>CALENDAR &amp; SIM →</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  topPanel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tvaEyebrow: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  heading: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 19,
    fontWeight: '700',
    marginTop: 2,
  },
  syncTime: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    marginTop: 4,
  },
  syncButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  syncButtonText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  semesterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  semChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  semChipActive: {
    backgroundColor: COLORS.accentDark,
    borderColor: COLORS.accent,
  },
  semChipText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
  semChipTextActive: {
    color: COLORS.textPrimary,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginTop: 8,
  },
  emptyTitle: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  emptyBtn: {
    marginTop: 14,
    backgroundColor: COLORS.accent,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyBtnText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '800',
  },
  list: {
    gap: 10,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardNexus: {
    borderColor: '#991B1B',
  },
  cardFailed: {
    borderColor: COLORS.warning,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardTitleWrap: {
    flex: 1,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  courseCode: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
  },
  nexusBadge: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: '#7F1D1D',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  nexusBadgeText: {
    color: COLORS.danger,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
  },
  failedBadge: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  failedBadgeText: {
    color: COLORS.warning,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
  },
  courseTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  percPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    minWidth: 62,
    alignItems: 'center',
  },
  percPillSafe: {
    backgroundColor: COLORS.safeBg,
    borderColor: '#1B5E3A',
  },
  percPillDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: '#7F1D1D',
  },
  percPillNeutral: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.border,
  },
  percText: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
  },
  safeText: {
    color: COLORS.safe,
  },
  dangerText: {
    color: COLORS.danger,
  },
  percTextNeutral: {
    color: COLORS.textSecondary,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 11,
  },
  statStrong: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  chevron: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
});
