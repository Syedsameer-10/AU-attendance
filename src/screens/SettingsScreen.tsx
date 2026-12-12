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
      <Text style={styles.heading}>Settings</Text>

      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.cardTitle}>Weekday 8:00 AM Reminder</Text>
            <Text style={styles.cardDesc}>
              Monday–Friday local notification ("Good morning! Time to sync
              your Anna University attendance."). No notifications on weekends.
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
          Active weekday schedules: {scheduledCount} / 5
        </Text>

        <Pressable style={styles.secondaryBtn} onPress={handleTestNotification}>
          <Text style={styles.secondaryBtnText}>Send Test Notification</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Portal Session</Text>
        <Text style={styles.cardDesc}>
          Last authenticated: {formatSyncTimestamp(lastAuthAt)}
        </Text>
        <Pressable style={styles.secondaryBtn} onPress={handleResetAuthMarker}>
          <Text style={styles.secondaryBtnText}>Reset Daily Auth Status</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>About</Text>
        <Text style={styles.cardDesc}>
          Anna University Attendance Tracker · Offline-first local SQLite
          storage · Official portal WebView authentication (never stores
          passwords).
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
    padding: 16,
    gap: 14,
  },
  heading: {
    color: COLORS.accent,
    fontFamily: MONO_FONT,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 10,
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
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  cardDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceElevated,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  feedbackBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.accentDark,
  },
  feedbackText: {
    color: COLORS.textPrimary,
    fontSize: 12,
  },
});
