import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, setPreference } from '../db/repository';
import {
  cancelWeekdayReminders,
  getScheduledReminderCount,
  requestNotificationPermissions,
  scheduleWeekdayMorningReminders,
} from '../notifications/scheduler';
import { clearAuthenticatedSession } from '../storage/secureSession';
import { COLORS, MONO_FONT } from '../theme/tokens';
import { formatSyncTimestamp } from '../utils/formatters';

interface SettingsScreenProps {
  lastAuthAt: string | null;
  onSessionCleared: () => void;
}

const NOTIF_PREF_KEY = 'weekday_8am_notifications_enabled';

export function SettingsScreen({
  lastAuthAt,
  onSessionCleared,
}: SettingsScreenProps) {
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(false);
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshState = async () => {
    const pref = await getPreference(NOTIF_PREF_KEY);
    const count = await getScheduledReminderCount();
    setRemindersEnabled(pref === 'true' && count > 0);
    setScheduledCount(count);
  };

  useEffect(() => {
    refreshState();
  }, []);

  const handleToggleReminders = async (next: boolean) => {
    setFeedback(null);
    if (next) {
      const result = await scheduleWeekdayMorningReminders();
      if (!result.scheduled) {
        setFeedback(result.reason ?? 'Could not enable reminders.');
        setRemindersEnabled(false);
        return;
      }
      await setPreference(NOTIF_PREF_KEY, 'true');
      setFeedback('Scheduled 8:00 AM reminders for Monday to Friday.');
    } else {
      await cancelWeekdayReminders();
      await setPreference(NOTIF_PREF_KEY, 'false');
      setFeedback('Weekday morning reminders disabled.');
    }
    await refreshState();
  };

  const handleTestNotification = async () => {
    try {
      const { granted, hasCustomChannel } =
        await requestNotificationPermissions();
      if (!granted) {
        setFeedback('Notification permission denied.');
        return;
      }
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Anna University Attendance',
          body: 'Good morning! Time to sync your Anna University attendance.',
          data: { targetScreen: 'login-sync' },
          ...(hasCustomChannel ? { channelId: 'au-daily-reminder' } : {}),
        },
        trigger: null,
      });
      setFeedback(
        'Test notification sent. Tap it to verify Login & Sync navigation.'
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Failed to send test notification.'
      );
    }
  };

  const handleResetAuthMarker = async () => {
    await clearAuthenticatedSession();
    onSessionCleared();
    setFeedback('Daily authentication marker cleared.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>TEMPAD CONFIGURATION // SETTINGS</Text>
      </View>

      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.cardTitle}>WEEKDAY 08:00 ALERT</Text>
            <Text style={styles.cardDesc}>
              Monday–Friday reminder ("Good morning! Time to sync your Anna
              University attendance."). Silent on weekends.
            </Text>
          </View>
          <Switch
            value={remindersEnabled}
            onValueChange={handleToggleReminders}
            trackColor={{ false: COLORS.surfaceElevated, true: COLORS.accentDark }}
            thumbColor={remindersEnabled ? COLORS.accent : COLORS.textSecondary}
          />
        </View>

        <Text style={styles.meta}>
          ACTIVE WEEKDAY TRIGGERS: {scheduledCount} / 5
        </Text>

        <Pressable style={styles.greenBtn} onPress={handleTestNotification}>
          <Text style={styles.greenBtnText}>[ SEND TEST NOTIFICATION ]</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>SESSION STATUS</Text>
        <Text style={styles.cardDesc}>
          LAST AUTHENTICATED: {formatSyncTimestamp(lastAuthAt)}
        </Text>
        <Pressable style={styles.amberBtn} onPress={handleResetAuthMarker}>
          <Text style={styles.amberBtnText}>[ RESET DAILY AUTH MARKER ]</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>SYSTEM SPEC</Text>
        <Text style={styles.cardDesc}>
          TVA TEMPAD // AU ATTENDANCE TRACKER · OFFLINE SQLITE CACHE · ZERO
          CREDENTIAL STORAGE
        </Text>
      </View>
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
    gap: 12,
    paddingBottom: 24,
  },
  banner: {
    backgroundColor: COLORS.accent,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  bannerText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 9,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
  cardTitle: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  cardDesc: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  meta: {
    color: COLORS.textMuted,
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  greenBtn: {
    backgroundColor: COLORS.safeBg,
    borderWidth: 1.5,
    borderColor: COLORS.safe,
    paddingVertical: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  greenBtnText: {
    color: COLORS.safe,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  amberBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    paddingVertical: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  amberBtnText: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  feedbackBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
  },
  feedbackText: {
    color: COLORS.textPrimary,
    fontFamily: MONO_FONT,
    fontSize: 11,
  },
});
