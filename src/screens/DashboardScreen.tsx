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

  const syncedSubjects = subjects.filter((s) => s.lastSyncedAt !== null);
  const nexusCount = syncedSubjects.filter(
    (s) => s.attendancePerc < 75
  ).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.bannerCard}>
        <View style={styles.bannerTop}>
          <Text style={styles.bannerEyebrow}>
            {activeSemester
              ? `${activeSemester.academicYear} // ${activeSemester.sessionName}`
              : 'SUBJECT MONITOR'}
          </Text>
          <Text
            style={[
              styles.bannerStatus,
              nexusCount > 0 ? styles.dangerText : styles.safeText,
            ]}
          >
            {subjects.length === 0
              ? 'NO DATA'
              : nexusCount > 0
              ? `${nexusCount} BELOW 75%`
              : `${syncedSubjects.length} SUBJECTS SAFE`}
          </Text>
        </View>

        <View style={styles.actionStrip}>
          <View>
            <Text style={styles.syncLabel}>LAST SNAPSHOT</Text>
            <Text style={styles.syncTime}>
              {formatSyncTimestamp(activeSemester?.lastSyncedAt ?? null)}
            </Text>
          </View>
          <Pressable style={styles.retroGreenBtn} onPress={onGoToSync}>
            <Text style={styles.retroGreenBtnText}>[ SYNC PORTAL ]</Text>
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
          <View style={styles.emptyBanner}>
            <Text style={styles.emptyBannerText}>TERMINAL INITIALIZATION</Text>
          </View>
          <View style={styles.emptyBody}>
            <Text style={styles.emptyDesc}>
              No subject records stored locally. Open PORTAL to authenticate
              through Anna University and download your attendance records.
            </Text>
            <Pressable style={styles.retroGreenBtnFull} onPress={onGoToSync}>
              <Text style={styles.retroGreenBtnText}>BEGIN PORTAL SYNC</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.list}>
          <View style={styles.tableHeader}>
            <Text style={[styles.colHeader, { flex: 1 }]}>
              SUBJECT // COURSE
            </Text>
            <Text style={styles.colHeader}>UNITS</Text>
            <Text style={[styles.colHeader, { width: 64, textAlign: 'right' }]}>
              STATUS
            </Text>
          </View>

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
                          <Text style={styles.nexusBadgeText}>
                            BELOW 75%
                          </Text>
                        </View>
                      ) : null}
                      {hasFailed ? (
                        <View style={styles.failedBadge}>
                          <Text style={styles.failedBadgeText}>
                            {neverSynced ? 'SYNC FAILED' : 'STALE'}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.courseTitle} numberOfLines={2}>
                      {subj.courseTitle}
                    </Text>
                  </View>

                  <View style={styles.unitsBox}>
                    <Text style={styles.unitsValue}>
                      {subj.totalPresent}/{subj.totalClasses}
                    </Text>
                    <Text style={styles.unitsLabel}>
                      ABS {subj.totalAbsent}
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
                  <Text style={styles.facultyText} numberOfLines={1}>
                    {subj.facultyName || 'STAFF UNLISTED'}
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
    padding: 12,
    paddingBottom: 24,
  },
  bannerCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 10,
  },
  bannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.tvaOrangeDark,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.tvaOrange,
  },
  bannerEyebrow: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  bannerStatus: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '800',
  },
  actionStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  syncLabel: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  syncTime: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  retroGreenBtn: {
    backgroundColor: COLORS.safeBg,
    borderWidth: 1.5,
    borderColor: COLORS.safe,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 4,
  },
  retroGreenBtnFull: {
    backgroundColor: COLORS.safeBg,
    borderWidth: 1.5,
    borderColor: COLORS.safe,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: 'center',
    marginTop: 14,
  },
  retroGreenBtnText: {
    color: COLORS.safe,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  semesterRow: {
    gap: 8,
    paddingBottom: 10,
  },
  semChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 4,
    backgroundColor: COLORS.surface,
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
    fontWeight: '800',
  },
  semChipTextActive: {
    color: COLORS.bg,
    fontWeight: '900',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    overflow: 'hidden',
    marginTop: 6,
  },
  emptyBanner: {
    backgroundColor: COLORS.accent,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  emptyBannerText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  emptyBody: {
    padding: 16,
  },
  emptyDesc: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  list: {
    gap: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  colHeader: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 6,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardNexus: {
    borderColor: COLORS.danger,
  },
  cardFailed: {
    borderColor: COLORS.warning,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontSize: 11,
    fontWeight: '800',
  },
  nexusBadge: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  nexusBadgeText: {
    color: COLORS.danger,
    fontFamily: MONO_FONT,
    fontSize: 8,
    fontWeight: '800',
  },
  failedBadge: {
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warning,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  failedBadgeText: {
    color: COLORS.warning,
    fontFamily: MONO_FONT,
    fontSize: 8,
    fontWeight: '800',
  },
  courseTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
  },
  unitsBox: {
    alignItems: 'flex-end',
    paddingRight: 4,
  },
  unitsValue: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
  },
  unitsLabel: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
  },
  percPill: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1.2,
    minWidth: 56,
    alignItems: 'center',
  },
  percPillSafe: {
    backgroundColor: COLORS.safeBg,
    borderColor: COLORS.safe,
  },
  percPillDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.danger,
  },
  percPillNeutral: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.border,
  },
  percText: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '800',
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
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: 'rgba(68, 38, 14, 0.5)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  facultyText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    flex: 1,
  },
  chevron: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '800',
  },
});
