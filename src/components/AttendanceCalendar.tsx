import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NormalizedAttendanceRecord } from '../portal/types';
import { COLORS, MONO_FONT } from '../theme/tokens';
import { getClassModeLabel } from '../utils/formatters';

interface AttendanceCalendarProps {
  records: NormalizedAttendanceRecord[];
}

const MONTH_MAP: Record<string, number> = {
  JAN: 0,
  FEB: 1,
  MAR: 2,
  APR: 3,
  MAY: 4,
  JUN: 5,
  JUL: 6,
  AUG: 7,
  SEP: 8,
  OCT: 9,
  NOV: 10,
  DEC: 11,
};

const MONTH_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const WEEKDAY_HEADERS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function parsePortalDate(dateStr: string): Date | null {
  const trimmed = dateStr.trim().toUpperCase();
  // Format: "09-DEC-26" or "09-DEC-2026"
  const parts = trimmed.split('-');
  if (parts.length === 3) {
    const day = Number(parts[0]);
    const month = MONTH_MAP[parts[1]];
    let year = Number(parts[2]);
    if (!Number.isNaN(day) && month !== undefined && !Number.isNaN(year)) {
      if (year < 100) {
        year += 2000;
      }
      return new Date(year, month, day);
    }
  }
  const fallback = new Date(dateStr);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AttendanceCalendar({ records }: AttendanceCalendarProps) {
  const { byDateKey, latestDate } = useMemo(() => {
    const map = new Map<string, NormalizedAttendanceRecord[]>();
    let maxDate: Date | null = null;

    for (const rec of records) {
      const parsed = parsePortalDate(rec.date);
      if (!parsed) continue;
      const key = toDateKey(parsed);
      const existing = map.get(key) ?? [];
      existing.push(rec);
      map.set(key, existing);
      if (!maxDate || parsed.getTime() > maxDate.getTime()) {
        maxDate = parsed;
      }
    }

    for (const [, list] of map.entries()) {
      list.sort((a, b) => Number(a.period) - Number(b.period));
    }

    return { byDateKey: map, latestDate: maxDate };
  }, [records]);

  const initialAnchor = latestDate ?? new Date();
  const [viewYear, setViewYear] = useState<number>(initialAnchor.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialAnchor.getMonth());
  const [selectedKey, setSelectedKey] = useState<string | null>(
    latestDate ? toDateKey(latestDate) : null
  );

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const grid: Array<{ day: number | null; key: string | null }> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      grid.push({ day: null, key: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(viewYear, viewMonth, d);
      grid.push({ day: d, key: toDateKey(dateObj) });
    }
    while (grid.length % 7 !== 0) {
      grid.push({ day: null, key: null });
    }
    return grid;
  }, [viewYear, viewMonth]);

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedRecords = selectedKey ? byDateKey.get(selectedKey) ?? [] : [];

  return (
    <View style={styles.container}>
      <View style={styles.monthBar}>
        <Pressable style={styles.navBtn} onPress={goToPrevMonth}>
          <Text style={styles.navBtnText}>‹</Text>
        </Pressable>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[viewMonth]} {viewYear}
        </Text>
        <Pressable style={styles.navBtn} onPress={goToNextMonth}>
          <Text style={styles.navBtnText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAY_HEADERS.map((wd) => (
          <Text key={wd} style={styles.weekHeader}>
            {wd}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell, idx) => {
          if (!cell.day || !cell.key) {
            return <View key={`empty-${idx}`} style={styles.cellEmpty} />;
          }

          const dayRecords = byDateKey.get(cell.key) ?? [];
          const hasClasses = dayRecords.length > 0;
          const presentCount = dayRecords.filter((r) => r.status === 'P').length;
          const absentCount = dayRecords.filter((r) => r.status === 'A').length;

          const isSelected = cell.key === selectedKey;

          let statusStyle = styles.cellNoClass;
          let dotColor: string | null = null;
          if (hasClasses) {
            if (absentCount === 0) {
              statusStyle = styles.cellPresent;
              dotColor = COLORS.safe;
            } else if (presentCount === 0) {
              statusStyle = styles.cellAbsent;
              dotColor = COLORS.danger;
            } else {
              statusStyle = styles.cellMixed;
              dotColor = COLORS.warning;
            }
          }

          return (
            <Pressable
              key={cell.key}
              style={[
                styles.cell,
                statusStyle,
                isSelected && styles.cellSelected,
              ]}
              onPress={() => setSelectedKey(cell.key)}
            >
              <Text
                style={[
                  styles.cellDayText,
                  hasClasses && styles.cellDayActive,
                  isSelected && styles.cellDaySelected,
                ]}
              >
                {cell.day}
              </Text>
              {dotColor ? (
                <View style={[styles.dot, { backgroundColor: dotColor }]} />
              ) : (
                <View style={styles.dotPlaceholder} />
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.safe }]} />
          <Text style={styles.legendText}>ALL PRESENT</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
          <Text style={styles.legendText}>MIXED</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.danger }]} />
          <Text style={styles.legendText}>ABSENT</Text>
        </View>
      </View>

      <View style={styles.detailBox}>
        <Text style={styles.detailHeader}>
          {selectedKey
            ? `TIMELINE LOG // ${selectedRecords[0]?.date ?? selectedKey}`
            : 'SELECT A DATE ON CALENDAR'}
        </Text>

        {selectedRecords.length === 0 ? (
          <Text style={styles.emptyDetailText}>
            No classes recorded on this date.
          </Text>
        ) : (
          selectedRecords.map((item, idx) => {
            const isPresent = item.status === 'P';
            return (
              <View
                key={`${item.refId}-${item.period}-${idx}`}
                style={styles.periodRow}
              >
                <View style={styles.periodLeft}>
                  <View style={styles.periodTag}>
                    <Text style={styles.periodTagText}>P{item.period}</Text>
                  </View>
                  <Text style={styles.periodMode}>
                    {getClassModeLabel(item.classMode)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.periodStatus,
                    isPresent ? styles.safeText : styles.dangerText,
                  ]}
                >
                  {isPresent
                    ? 'ATTENDED'
                    : item.status === 'A'
                    ? 'ABSENT'
                    : item.status}
                </Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
  },
  monthBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  navBtn: {
    width: 34,
    height: 30,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    color: COLORS.accent,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 20,
  },
  monthTitle: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekHeader: {
    flex: 1,
    textAlign: 'center',
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellEmpty: {
    width: '14.285%',
    aspectRatio: 1,
    padding: 2,
  },
  cell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 2,
  },
  cellNoClass: {
    backgroundColor: 'transparent',
  },
  cellPresent: {
    backgroundColor: COLORS.safeBg,
    borderColor: '#1B5E3A',
  },
  cellAbsent: {
    backgroundColor: COLORS.dangerBg,
    borderColor: '#7F1D1D',
  },
  cellMixed: {
    backgroundColor: COLORS.warningBg,
    borderColor: '#78350F',
  },
  cellSelected: {
    borderColor: COLORS.accent,
    borderWidth: 2,
  },
  cellDayText: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '600',
  },
  cellDayActive: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  cellDaySelected: {
    color: COLORS.accent,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 2,
  },
  dotPlaceholder: {
    width: 5,
    height: 5,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    marginTop: 10,
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  detailBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: 12,
  },
  detailHeader: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  emptyDetailText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 12,
  },
  periodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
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
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  periodTagText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
  periodMode: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 12,
  },
  periodStatus: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  safeText: {
    color: COLORS.safe,
  },
  dangerText: {
    color: COLORS.danger,
  },
});
