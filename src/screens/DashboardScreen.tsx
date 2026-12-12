import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StoredSemester, StoredSubject } from '../db/repository';
import { COLORS } from '../theme/tokens';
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
      <View style={styles.topRow}>
        <View>
          <Text style={styles.heading}>Subjects</Text>
          <Text style={styles.syncTime}>
            Last sync: {formatSyncTimestamp(activeSemester?.lastSyncedAt ?? null)}
          </Text>
        </View>
        <Pressable style={styles.syncButton} onPress={onGoToSync}>
          <Text style={styles.syncButtonText}>Sync Now</Text>
        </Pressable>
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
          <Text style={styles.emptyTitle}>No attendance synced yet</Text>
          <Text style={styles.emptyDesc}>
            Go to Login & Sync to sign in through the official Anna University
            portal and retrieve your subject-wise attendance.
          </Text>
          <Pressable style={styles.emptyBtn} onPress={onGoToSync}>
            <Text style={styles.emptyBtnText}>Open Login & Sync</Text>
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
                style={[styles.card, hasFailed && styles.cardFailed]}
                onPress={() => onSelectSubject(subj.id)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleWrap}>
                    <View style={styles.codeRow}>
                      <Text style={styles.courseCode}>{subj.courseCode}</Text>
                      {hasFailed ? (
                        <View style={styles.failedBadge}>
                          <Text style={styles.failedBadgeText}>
                            {neverSynced ? 'SYNC FAILED' : 'STALE · SYNC FAILED'}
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
                    Present: <Text style={styles.statStrong}>{subj.totalPresent}</Text>
                    {'  ·  '}
                    Absent: <Text style={styles.statStrong}>{subj.totalAbsent}</Text>
                    {'  ·  '}
                    Total: <Text style={styles.statStrong}>{subj.totalClasses}</Text>
                  </Text>
                  <Text style={styles.chevron}>Details →</Text>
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  syncTime: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  syncButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  syncButtonText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '700',
  },
  semesterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  semChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  semChipActive: {
    backgroundColor: COLORS.accentDark,
    borderColor: COLORS.accent,
  },
  semChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  semChipTextActive: {
    color: COLORS.textPrimary,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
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
    borderRadius: 10,
    alignItems: 'center',
  },
  emptyBtnText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    gap: 10,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    gap: 8,
  },
  courseCode: {
    color: COLORS.accent,
    fontSize: 12,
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
    fontSize: 10,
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
    borderRadius: 8,
    minWidth: 58,
    alignItems: 'center',
  },
  percPillSafe: {
    backgroundColor: COLORS.safeBg,
  },
  percPillDanger: {
    backgroundColor: COLORS.dangerBg,
  },
  percPillNeutral: {
    backgroundColor: COLORS.surfaceElevated,
  },
  percText: {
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
    fontSize: 12,
  },
  statStrong: {
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  chevron: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '600',
  },
});
