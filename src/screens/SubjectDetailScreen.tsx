import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AttendanceCalendar } from '../components/AttendanceCalendar';
import { StoredSubject } from '../db/repository';
import { NormalizedAttendanceRecord } from '../portal/types';
import {
  ATTENDANCE_THRESHOLD,
  calculateWhatIfPredictions,
} from '../simulator/whatIf';
import { COLORS, MONO_FONT } from '../theme/tokens';
import { formatSyncTimestamp } from '../utils/formatters';

interface SubjectDetailScreenProps {
  subject: StoredSubject;
  records: NormalizedAttendanceRecord[];
  onBack: () => void;
}

export function SubjectDetailScreen({
  subject,
  records,
  onBack,
}: SubjectDetailScreenProps) {
  const predictions = useMemo(
    () =>
      calculateWhatIfPredictions(subject.totalPresent, subject.totalClasses, 4),
    [subject.totalPresent, subject.totalClasses]
  );

  const isSafe = subject.attendancePerc >= ATTENDANCE_THRESHOLD;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>← TIMELINE</Text>
        </Pressable>
        <View style={styles.tvaTag}>
          <Text style={styles.tvaTagText}>TVA // {subject.courseCode}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroLabel}>SUBJECT FILE</Text>
            <View
              style={[
                styles.statusBadge,
                isSafe ? styles.statusSafe : styles.statusDanger,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  isSafe ? styles.safeText : styles.dangerText,
                ]}
              >
                {isSafe ? 'ON TIMELINE (≥ 75%)' : 'WARNING! NEXUS EVENT (< 75%)'}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{subject.courseTitle}</Text>
          {subject.facultyName ? (
            <Text style={styles.faculty}>HANDLER: {subject.facultyName}</Text>
          ) : null}
          <Text style={styles.syncMeta}>
            SYNCED: {formatSyncTimestamp(subject.lastSyncedAt)}
            {subject.syncStatus === 'failed'
              ? ` · SYNC FAILED (${subject.lastError ?? 'ERROR'})`
              : ''}
          </Text>
        </View>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryBox}>
            <Text style={styles.boxLabel}>ATTEND %</Text>
            <Text
              style={[
                styles.boxValue,
                isSafe ? styles.safeText : styles.dangerText,
              ]}
            >
              {subject.attendancePerc}%
            </Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.boxLabel}>TOTAL</Text>
            <Text style={styles.boxValue}>{subject.totalClasses}</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.boxLabel}>PRESENT</Text>
            <Text style={[styles.boxValue, styles.safeText]}>
              {subject.totalPresent}
            </Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.boxLabel}>ABSENT</Text>
            <Text style={[styles.boxValue, styles.dangerText]}>
              {subject.totalAbsent}
            </Text>
          </View>
        </View>

        <View style={styles.secondaryRow}>
          <View style={styles.miniBox}>
            <Text style={styles.miniLabel}>OD</Text>
            <Text style={styles.miniValue}>{subject.totalOD}</Text>
          </View>
          <View style={styles.miniBox}>
            <Text style={styles.miniLabel}>ML</Text>
            <Text style={styles.miniValue}>{subject.totalML}</Text>
          </View>
          <View style={styles.miniBox}>
            <Text style={styles.miniLabel}>INTERN</Text>
            <Text style={styles.miniValue}>{subject.totalIN}</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>CHRONOLOGY CALENDAR</Text>
          <Text style={styles.sectionSubtitle}>
            Tap any highlighted date to inspect period-wise attendance.
          </Text>
          <AttendanceCalendar records={records} />
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>BRANCH SIMULATOR (WHAT-IF)</Text>
          <Text style={styles.sectionSubtitle}>
            Projected percentage if you miss the next 1–4 classes (read-only).
          </Text>

          <View style={styles.predList}>
            {predictions.map((p) => (
              <View key={p.missedClasses} style={styles.predRow}>
                <View>
                  <Text style={styles.predLabel}>
                    MISS NEXT {p.missedClasses}{' '}
                    {p.missedClasses === 1 ? 'CLASS' : 'CLASSES'}
                  </Text>
                  <Text style={styles.predSub}>
                    {p.projectedPresent} / {p.projectedTotal} UNITS
                  </Text>
                </View>

                <View style={styles.predRight}>
                  <Text
                    style={[
                      styles.predPerc,
                      p.isAboveThreshold ? styles.safeText : styles.dangerText,
                    ]}
                  >
                    {p.predictedPercentage.toFixed(1)}%
                  </Text>
                  <Text
                    style={[
                      styles.predBadge,
                      p.isAboveThreshold ? styles.safeText : styles.dangerText,
                    ]}
                  >
                    {p.isAboveThreshold ? 'SAFE ≥ 75%' : 'NEXUS < 75%'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  backText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '700',
  },
  tvaTag: {
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  tvaTagText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    borderRadius: 10,
    padding: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  heroLabel: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusSafe: {
    backgroundColor: COLORS.safeBg,
    borderColor: '#1B5E3A',
  },
  statusDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: '#7F1D1D',
  },
  statusBadgeText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '700',
  },
  faculty: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    marginTop: 6,
  },
  syncMeta: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
    marginTop: 4,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
  },
  boxLabel: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
  },
  boxValue: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  miniBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniLabel: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  miniValue: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginTop: 14,
  },
  sectionTitle: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  predList: {
    marginTop: 12,
    gap: 8,
  },
  predRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
  },
  predLabel: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
  },
  predSub: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    marginTop: 2,
  },
  predRight: {
    alignItems: 'flex-end',
  },
  predPerc: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
  },
  predBadge: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  safeText: {
    color: COLORS.safe,
  },
  dangerText: {
    color: COLORS.danger,
  },
});
