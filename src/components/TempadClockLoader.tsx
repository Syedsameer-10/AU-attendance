import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { COLORS, MONO_FONT } from '../theme/tokens';

interface TempadClockLoaderProps {
  greeting?: string;
  message?: string;
  compact?: boolean;
}

const TICK_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function TempadClockLoader({
  greeting = 'HOWDY!',
  message = 'SYNCING TIMELINE...',
  compact = false,
}: TempadClockLoaderProps) {
  const minuteSpin = useRef(new Animated.Value(0)).current;
  const hourSpin = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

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
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    minuteLoop.start();
    hourLoop.start();
    floatLoop.start();

    return () => {
      minuteLoop.stop();
      hourLoop.stop();
      floatLoop.stop();
    };
  }, [floatAnim, hourSpin, minuteSpin]);

  const minuteRotate = minuteSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const hourRotate = hourSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const size = compact ? 76 : 108;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={styles.speechBubble}>
        <Text style={styles.speechText}>{greeting}</Text>
      </View>

      <Animated.View
        style={[
          styles.clockBody,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ translateY: floatAnim }],
          },
        ]}
      >
        {TICK_ANGLES.map((deg) => (
          <View
            key={deg}
            style={[
              styles.tickWrap,
              {
                transform: [{ rotate: `${deg}deg` }],
              },
            ]}
          >
            <View style={styles.tickMark} />
          </View>
        ))}

        {/* Eyes */}
        <View style={[styles.eyesRow, compact && styles.eyesRowCompact]}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>

        {/* Animated Clock Hands */}
        <Animated.View
          style={[
            styles.handContainer,
            { transform: [{ rotate: hourRotate }] },
          ]}
        >
          <View style={[styles.hourHand, compact && styles.hourHandCompact]} />
        </Animated.View>

        <Animated.View
          style={[
            styles.handContainer,
            { transform: [{ rotate: minuteRotate }] },
          ]}
        >
          <View style={[styles.minuteHand, compact && styles.minuteHandCompact]} />
        </Animated.View>

        <View style={styles.centerPin} />

        {/* Friendly Smile */}
        <View style={[styles.smile, compact && styles.smileCompact]} />
      </Animated.View>

      <Text style={styles.messageText}>{message}</Text>
      <Text style={styles.footerTag}>TVA // CHRONO-ATTENDANCE UNIT</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    borderRadius: 12,
  },
  containerCompact: {
    padding: 14,
  },
  speechBubble: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 12,
  },
  speechText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  clockBody: {
    backgroundColor: '#1E1106',
    borderWidth: 3,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tickWrap: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  tickMark: {
    width: 2,
    height: 6,
    backgroundColor: COLORS.borderLight,
  },
  eyesRow: {
    position: 'absolute',
    top: 26,
    flexDirection: 'row',
    gap: 18,
  },
  eyesRowCompact: {
    top: 18,
    gap: 12,
  },
  eye: {
    width: 7,
    height: 9,
    borderRadius: 4,
    backgroundColor: COLORS.textPrimary,
  },
  handContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourHand: {
    width: 3,
    height: 24,
    backgroundColor: COLORS.accent,
    borderRadius: 2,
    marginBottom: 24,
  },
  hourHandCompact: {
    height: 16,
    marginBottom: 16,
  },
  minuteHand: {
    width: 2,
    height: 34,
    backgroundColor: COLORS.textPrimary,
    borderRadius: 2,
    marginBottom: 34,
  },
  minuteHandCompact: {
    height: 24,
    marginBottom: 24,
  },
  centerPin: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  smile: {
    position: 'absolute',
    bottom: 22,
    width: 22,
    height: 10,
    borderBottomWidth: 2,
    borderColor: COLORS.accent,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  smileCompact: {
    bottom: 14,
    width: 16,
    height: 8,
  },
  messageText: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 14,
    textAlign: 'center',
  },
  footerTag: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 4,
  },
});
