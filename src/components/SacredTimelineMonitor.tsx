import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Pattern,
  Rect,
} from 'react-native-svg';
import { COLORS, MONO_FONT } from '../theme/tokens';

interface SacredTimelineMonitorProps {
  title: string;
  subtitle: string;
  isNexusWarning?: boolean;
  /** Optional 0..100 attendance percentage for plotting branch offset on Subject Details */
  attendancePerc?: number;
  /** Optional predicted percentages (miss 1..4) to plot forward branch projection */
  predictedPercs?: number[];
}

export function SacredTimelineMonitor({
  title,
  subtitle,
  isNexusWarning = false,
  attendancePerc,
  predictedPercs,
}: SacredTimelineMonitorProps) {
  // Compute vertical Y offset on 96px tall monitor (center Sacred Timeline at y=48, red threshold rails at y=22 & y=74)
  // 100% -> y=48 (on Sacred Timeline), 75% -> y=70 (red threshold rail), <75% -> crosses below red rail!
  const mapPercToY = (perc: number): number => {
    const clamped = Math.max(35, Math.min(100, perc));
    // 100% => 48, 75% => 72, 50% => 90
    return 48 + ((100 - clamped) / 25) * 24;
  };

  const hasSingleSubject = typeof attendancePerc === 'number';
  const currentY = hasSingleSubject ? mapPercToY(attendancePerc) : 48;

  return (
    <View style={styles.monitorBox}>
      <View style={styles.headerStrip}>
        <Text style={styles.headerTitle}>{title}</Text>
        <Text
          style={[
            styles.headerStatus,
            isNexusWarning ? styles.dangerText : styles.safeText,
          ]}
        >
          {subtitle}
        </Text>
      </View>

      <View style={styles.svgWrap}>
        <Svg width="100%" height={98} viewBox="0 0 320 98">
          <Defs>
            <Pattern
              id="tvaGrid"
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
            >
              <Path
                d="M 16 0 L 0 0 0 16"
                fill="none"
                stroke="rgba(255, 160, 36, 0.14)"
                strokeWidth="0.7"
              />
            </Pattern>
          </Defs>

          <Rect width="320" height="98" fill="#070402" />
          <Rect width="320" height="98" fill="url(#tvaGrid)" />

          {/* Red threshold rails (like TVA red-line boundaries) */}
          <Line
            x1="0"
            y1="24"
            x2="320"
            y2="24"
            stroke="rgba(255, 67, 41, 0.55)"
            strokeWidth="1.2"
          />
          <Line
            x1="0"
            y1="72"
            x2="320"
            y2="72"
            stroke="rgba(255, 67, 41, 0.75)"
            strokeWidth="1.4"
          />

          {/* Glowing Sacred Timeline core wave */}
          <Path
            d="M 0 48 Q 55 44, 110 49 T 220 47 T 320 48"
            fill="none"
            stroke="rgba(255, 160, 36, 0.35)"
            strokeWidth="5"
          />
          <Path
            d="M 0 48 Q 55 44, 110 49 T 220 47 T 320 48"
            fill="none"
            stroke={COLORS.textPrimary}
            strokeWidth="2"
          />

          {hasSingleSubject ? (
            <>
              {/* Subject current timeline divergence curve */}
              <Path
                d={`M 20 48 C 90 48, 120 ${currentY}, 185 ${currentY}`}
                fill="none"
                stroke={isNexusWarning ? COLORS.danger : COLORS.safe}
                strokeWidth="2.4"
              />
              <Circle
                cx="185"
                cy={currentY}
                r="4"
                fill={isNexusWarning ? COLORS.danger : COLORS.safe}
              />

              {/* Forward What-If branches (miss 1..4) */}
              {(predictedPercs ?? []).map((p, idx) => {
                const targetX = 218 + idx * 26;
                const targetY = mapPercToY(p);
                const overThreshold = p < 75;
                return (
                  <React.Fragment key={idx}>
                    <Path
                      d={`M 185 ${currentY} Q ${198 + idx * 10} ${targetY}, ${targetX} ${targetY}`}
                      fill="none"
                      stroke={overThreshold ? COLORS.danger : COLORS.accent}
                      strokeWidth="1.4"
                      strokeDasharray={overThreshold ? '3 2' : undefined}
                    />
                    <Circle
                      cx={targetX}
                      cy={targetY}
                      r="2.8"
                      fill={overThreshold ? COLORS.danger : COLORS.accent}
                    />
                  </React.Fragment>
                );
              })}
            </>
          ) : (
            <>
              {/* Decorative TVA organic branch tendrils for Dashboard monitor */}
              <Path
                d="M 45 47 C 70 46, 85 33, 118 29"
                fill="none"
                stroke={COLORS.tvaOrange}
                strokeWidth="1.5"
              />
              <Path
                d="M 88 49 C 115 52, 130 66, 165 69"
                fill="none"
                stroke={COLORS.accent}
                strokeWidth="1.5"
              />
              <Path
                d="M 135 48 C 165 44, 188 26, 226 19"
                fill="none"
                stroke={isNexusWarning ? COLORS.danger : COLORS.tvaOrange}
                strokeWidth="1.7"
              />
              <Path
                d="M 192 47 C 218 53, 240 69, 282 78"
                fill="none"
                stroke={isNexusWarning ? COLORS.danger : COLORS.accent}
                strokeWidth="1.7"
              />
              <Path
                d="M 240 48 C 262 43, 278 33, 304 31"
                fill="none"
                stroke={COLORS.tvaOrange}
                strokeWidth="1.3"
              />
            </>
          )}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  monitorBox: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  headerStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.tvaOrangeDark,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.tvaOrange,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headerStatus: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  safeText: {
    color: COLORS.safe,
  },
  dangerText: {
    color: COLORS.textPrimary,
  },
  svgWrap: {
    width: '100%',
    height: 98,
  },
});
