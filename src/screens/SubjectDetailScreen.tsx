import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AttendanceCalendar } from '../components/AttendanceCalendar';
import { SacredTimelineMonitor } from '../components/SacredTimelineMonitor';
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
          <Text style={styles.backText}>← [ RETURN ]</Text>
        </Pressable>
        <View style={styles.tvaTag}>
          <Text style={styles.tvaTagText}>{subject.courseCode}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Sacred Timeline Monitor showing current branch + 4 What-If curves */}
        <SacredTimelineMonitor
          title={`SUBJECT FILE // ${subject.courseCode}`}
          subtitle={
            isSafe ? 'ON TIMELINE (≥ 75%)' : 'WARNING! NEXUS EVENT (< 75%)'
          }
          isNexusWarning={!isSafe}
          attendancePerc={subject.attendancePerc}
          predictedPercs={predictions.map((p) => p.predictedPercentage)}
        />

        <View style={styles.titleBlock}>
          <Text style={styles.title}>{subject.courseTitle}</Text>
          {subject.facultyName ? (
            <Text style={styles.faculty}>HANDLER: {subject.facultyName}</Text>
          ) : null}
          <Text style={styles.syncMeta}>
            LAST SYNC: {formatSyncTimestamp(subject.lastSyncedAt)}
            {subject.syncStatus === 'failed'
              ? ` · FAILED (${subject.lastError ?? 'ERROR'})`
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

        {/* Retro CRT Calendar Matrix */}
        <View style={styles.sectionGap}>
          <AttendanceCalendar records={records} />
        </View>

        {/* Retro CRT Branch Simulator */}
        <View style={styles.simFrame}>
          <View style={styles.simBanner}>
            <Text style={styles.simBannerText}>
              BRANCH SIMULATOR // WHAT-IF (READ-ONLY)
            </Text>
          </View>

          <View style={styles.predList}>
            {predictions.map((p) => (
              <View
                key={p.missedClasses}
                style={[
                  styles.predRow,
                  p.isAboveThreshold ? styles.predRowSafe : styles.predRowDanger,
                ]}
              >
                <View>
                  <Text style={styles.predLabel}>
                    MISS NEXT {p.missedClasses}{' '}
                    {p.missedClasses === 1 ? 'CLASS' : 'CLASSES'}
                  </Text>
                  <Text style={styles.predSub}>
                    {p.projectedPresent} / {p.projectedTotal} CONDUCTED UNITS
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
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  backBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    borderRadius: 4,
  },
  backText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
  },
  tvaTag: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 4,
  },
  tvaTagText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 12,
    paddingBottom: 28,
  },
  titleBlock: {
    marginTop: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 6,
    padding: 12,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  faculty: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    marginTop: 5,
  },
  syncMeta: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
    marginTop: 3,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 6,
    padding: 9,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
  },
  boxLabel: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
  },
  boxValue: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 3,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  miniBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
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
    fontWeight: '800',
  },
  miniValue: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '800',
  },
  sectionGap: {
    marginTop: 12,
  },
  simFrame: {
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  simBanner: {
    backgroundColor: COLORS.accent,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  simBannerText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  predList: {
    padding: 10,
    gap: 8,
  },
  predRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 5,
    borderWidth: 1,
    padding: 10,
  },
  predRowSafe: {
    backgroundColor: COLORS.safeBg,
    borderColor: '#1E6B3A',
  },
  predRowDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: '#8B1D14',
  },
  predLabel: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
  },
  predSub: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 9,
    marginTop: 2,
  },
  predRight: {
    alignItems: 'flex-end',
  },
  predPerc: {
    fontFamily: MONO_FONT,
    fontSize: 14,
    fontWeight: '800',
  },
  predBadge: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
    marginTop: 1,
  },
  safeText: {
    color: COLORS.safe,
  },
  dangerText: {
    color: COLORS.danger,
  },
});
