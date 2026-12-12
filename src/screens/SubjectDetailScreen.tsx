import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StoredSubject } from '../db/repository';
import { NormalizedAttendanceRecord } from '../portal/types';
import {
  ATTENDANCE_THRESHOLD,
  calculateWhatIfPredictions,
} from '../simulator/whatIf';
import { COLORS } from '../theme/tokens';
import { formatSyncTimestamp, getClassModeLabel } from '../utils/formatters';

interface SubjectDetailScreenProps {
  subject: StoredSubject;
  records: NormalizedAttendanceRecord[];
  onBack: () => void;
}

interface DayGroup {
  date: string;
  items: NormalizedAttendanceRecord[];
  presentCount: number;
  absentCount: number;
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

  const groupedDays = useMemo<DayGroup[]>(() => {
    const map = new Map<string, NormalizedAttendanceRecord[]>();
    for (const rec of records) {
      const list = map.get(rec.date) ?? [];
      list.push(rec);
      map.set(rec.date, list);
    }

    const groups: DayGroup[] = [];
    for (const [date, items] of map.entries()) {
      items.sort((a, b) => Number(a.period) - Number(b.period));
      const presentCount = items.filter((i) => i.status === 'P').length;
      const absentCount = items.filter((i) => i.status === 'A').length;
      groups.push({ date, items, presentCount, absentCount });
    }
    return groups;
  }, [records]);

  const isSafe = subject.attendancePerc >= ATTENDANCE_THRESHOLD;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.topCode}>{subject.courseCode}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{subject.courseTitle}</Text>
        {subject.facultyName ? (
          <Text style={styles.faculty}>{subject.facultyName}</Text>
        ) : null}
        <Text style={styles.syncMeta}>
          Last synced: {formatSyncTimestamp(subject.lastSyncedAt)}
          {subject.syncStatus === 'failed'
            ? ` · Last sync failed (${subject.lastError ?? 'Error'})`
            : ''}
        </Text>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryBox}>
            <Text style={styles.boxLabel}>ATTENDANCE</Text>
            <Text
              style={[
                styles.boxValue,
                isSafe ? styles.safeText : styles.dangerText,
              ]}
            >
              {subject.attendancePerc}%
            </Text>
            <Text
              style={[
                styles.thresholdNote,
                isSafe ? styles.safeText : styles.dangerText,
              ]}
            >
              {isSafe ? 'Safe (≥ 75%)' : 'Below 75%'}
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
            <Text style={styles.miniLabel}>ON DUTY</Text>
            <Text style={styles.miniValue}>{subject.totalOD}</Text>
          </View>
          <View style={styles.miniBox}>
            <Text style={styles.miniLabel}>MEDICAL LEAVE</Text>
            <Text style={styles.miniValue}>{subject.totalML}</Text>
          </View>
          <View style={styles.miniBox}>
            <Text style={styles.miniLabel}>INTERN</Text>
            <Text style={styles.miniValue}>{subject.totalIN}</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>What-If Attendance Simulator</Text>
          <Text style={styles.sectionSubtitle}>
            Projections if you miss the next 1 to 4 classes (does not modify
            saved attendance).
          </Text>

          <View style={styles.predList}>
            {predictions.map((p) => (
              <View key={p.missedClasses} style={styles.predRow}>
                <View>
                  <Text style={styles.predLabel}>
                    Miss next {p.missedClasses}{' '}
                    {p.missedClasses === 1 ? 'class' : 'classes'}
                  </Text>
                  <Text style={styles.predSub}>
                    {p.projectedPresent} / {p.projectedTotal} classes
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
                    {p.isAboveThreshold ? '≥ 75% Safe' : '< 75% Below'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Date & Period History ({records.length})
          </Text>
          {groupedDays.length === 0 ? (
            <Text style={styles.emptyText}>
              No date-wise attendance records available yet.
            </Text>
          ) : (
            groupedDays.map((group) => (
              <View key={group.date} style={styles.dayCard}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayDate}>{group.date}</Text>
                  <Text style={styles.dayCounts}>
                    <Text style={styles.safeText}>✓ {group.presentCount}</Text>
                    {'   '}
                    <Text style={styles.dangerText}>✗ {group.absentCount}</Text>
                  </Text>
                </View>

                {group.items.map((item, idx) => {
                  const present = item.status === 'P';
                  return (
                    <View
                      key={`${item.refId}-${item.period}-${idx}`}
                      style={styles.periodRow}
                    >
                      <View style={styles.periodLeft}>
                        <View style={styles.periodTag}>
                          <Text style={styles.periodTagText}>
                            P{item.period}
                          </Text>
                        </View>
                        <Text style={styles.periodMode}>
                          {getClassModeLabel(item.classMode)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.periodStatus,
                          present ? styles.safeText : styles.dangerText,
                        ]}
                      >
                        {present
                          ? 'Attended'
                          : item.status === 'A'
                          ? 'Absent'
                          : item.status}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ))
          )}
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
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  backText: {
    color: COLORS.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  topCode: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  faculty: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  syncMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  boxLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  boxValue: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  thresholdNote: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  miniBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  miniValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 16,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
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
    borderRadius: 8,
    padding: 10,
  },
  predLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  predSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  predRight: {
    alignItems: 'flex-end',
  },
  predPerc: {
    fontSize: 15,
    fontWeight: '700',
  },
  predBadge: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  safeText: {
    color: COLORS.safe,
  },
  dangerText: {
    color: COLORS.danger,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 10,
  },
  dayCard: {
    marginTop: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 10,
    padding: 10,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dayDate: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  dayCounts: {
    fontSize: 12,
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  periodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  periodTag: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  periodTagText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  periodMode: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  periodStatus: {
    fontSize: 12,
    fontWeight: '700',
  },
});
