import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Rect,
} from 'react-native-svg';
import { COLORS, MONO_FONT } from '../theme/tokens';

interface TempadClockLoaderProps {
  greeting?: string;
  message?: string;
}

const TICK_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function TempadClockLoader({
  greeting = 'HOWDY!',
  message = 'SYNCING TIMELINE...',
}: TempadClockLoaderProps) {
  const minuteSpin = useRef(new Animated.Value(0)).current;
  const hourSpin = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    const minuteLoop = Animated.loop(
      Animated.timing(minuteSpin, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const hourLoop = Animated.loop(
      Animated.timing(hourSpin, {
        toValue: 1,
        duration: 9600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -5,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.55,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );

    minuteLoop.start();
    hourLoop.start();
    floatLoop.start();
    pulseLoop.start();

    return () => {
      minuteLoop.stop();
      hourLoop.stop();
      floatLoop.stop();
      pulseLoop.stop();
    };
  }, [floatAnim, hourSpin, minuteSpin, pulseAnim]);

  const minuteRotate = minuteSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const hourRotate = hourSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.card}>
      {/* Inverted phosphor banner like "LET'S SEE WHAT YA KNOW?" */}
      <View style={styles.banner}>
        <Text style={styles.bannerText}>{greeting}</Text>
      </View>

      <Animated.View
        style={[
          styles.mascotWrap,
          { transform: [{ translateY: floatAnim }] },
        ]}
      >
        {/* Vector retro cartoon clock dial + arms/legs */}
        <Svg width={136} height={136} viewBox="0 0 136 136">
          {/* Outer CRT halo */}
          <Circle
            cx="68"
            cy="64"
            r="52"
            fill="rgba(255, 160, 36, 0.08)"
            stroke="rgba(255, 160, 36, 0.35)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />

          {/* Retro waving arms */}
          <Path
            d="M 22 66 Q 10 54, 14 42"
            fill="none"
            stroke={COLORS.accent}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Circle cx="14" cy="40" r="4.5" fill={COLORS.textPrimary} />
          <Path
            d="M 114 66 Q 126 56, 122 44"
            fill="none"
            stroke={COLORS.accent}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Circle cx="122" cy="42" r="4.5" fill={COLORS.textPrimary} />

          {/* Retro boots/legs */}
          <Path
            d="M 55 106 L 52 124 L 44 124"
            fill="none"
            stroke={COLORS.accent}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M 81 106 L 84 124 L 92 124"
            fill="none"
            stroke={COLORS.accent}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Main clock body */}
          <Circle
            cx="68"
            cy="64"
            r="44"
            fill="#1D1006"
            stroke={COLORS.accent}
            strokeWidth="3.5"
          />
          <Circle
            cx="68"
            cy="64"
            r="38"
            fill="none"
            stroke={COLORS.borderLight}
            strokeWidth="1"
          />

          {/* 12 dial ticks */}
          {TICK_ANGLES.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 68 + Math.sin(rad) * 34;
            const y1 = 64 - Math.cos(rad) * 34;
            const x2 = 68 + Math.sin(rad) * 39;
            const y2 = 64 - Math.cos(rad) * 39;
            return (
              <Line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={deg % 90 === 0 ? COLORS.textPrimary : COLORS.accent}
                strokeWidth={deg % 90 === 0 ? '2.2' : '1.4'}
              />
            );
          })}

          {/* Vintage pie-cut eyes */}
          <Ellipse cx="54" cy="52" rx="6" ry="9" fill={COLORS.textPrimary} />
          <Ellipse cx="82" cy="52" rx="6" ry="9" fill={COLORS.textPrimary} />
          <Path d="M 55 48 L 60 52 L 55 55 Z" fill="#1D1006" />
          <Path d="M 83 48 L 88 52 L 83 55 Z" fill="#1D1006" />

          {/* Smile */}
          <Path
            d="M 52 74 Q 68 88, 84 74"
            fill="none"
            stroke={COLORS.accent}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <Rect x="49" y="72" width="4" height="2" fill={COLORS.accent} />
          <Rect x="83" y="72" width="4" height="2" fill={COLORS.accent} />
        </Svg>

        {/* Animated rotating hands overlaid directly on clock center (68, 64) */}
        <Animated.View
          style={[
            styles.handsPivot,
            { transform: [{ rotate: hourRotate }] },
          ]}
        >
          <View style={styles.hourHand} />
        </Animated.View>
        <Animated.View
          style={[
            styles.handsPivot,
            { transform: [{ rotate: minuteRotate }] },
          ]}
        >
          <View style={styles.minuteHand} />
        </Animated.View>
        <View style={styles.centerPin} />
      </Animated.View>

      <Animated.Text style={[styles.messageText, { opacity: pulseAnim }]}>
        {message}
      </Animated.Text>
      <Text style={styles.footerTag}>AGENT CLOCK // TVA TEMPAD</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    paddingBottom: 16,
  },
  banner: {
    width: '100%',
    backgroundColor: COLORS.accent,
    paddingVertical: 7,
    paddingHorizontal: 14,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.textPrimary,
  },
  bannerText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  mascotWrap: {
    width: 136,
    height: 136,
    marginTop: 8,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  handsPivot: {
    position: 'absolute',
    top: 20,
    left: 24,
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourHand: {
    width: 3,
    height: 20,
    backgroundColor: COLORS.tvaOrange,
    borderRadius: 2,
    marginBottom: 20,
  },
  minuteHand: {
    width: 2.5,
    height: 30,
    backgroundColor: COLORS.textPrimary,
    borderRadius: 2,
    marginBottom: 30,
  },
  centerPin: {
    position: 'absolute',
    top: 60,
    left: 64,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
    borderWidth: 1,
    borderColor: COLORS.bg,
  },
  messageText: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 14,
  },
  footerTag: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 9,
    letterSpacing: 1.1,
    marginTop: 4,
  },
});
