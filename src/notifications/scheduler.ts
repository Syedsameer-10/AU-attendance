import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'au-daily-reminder';
const REMINDER_TAG = 'au-weekday-8am';

// Expo Notifications weekday numbering: 1 = Sunday, 2 = Monday, ..., 6 = Friday, 7 = Saturday
const WEEKDAYS_MON_TO_FRI = [2, 3, 4, 5, 6];

export function configureNotificationBehavior(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily Attendance Sync Reminder',
      importance: Notifications.AndroidImportance.HIGH,
    });
    return true;
  } catch {
    // Expo Go on some Android builds throws NPE in ExpoNotificationChannelManager;
    // falling back to the default channel still delivers local notifications.
    return false;
  }
}

export async function requestNotificationPermissions(): Promise<{
  granted: boolean;
  hasCustomChannel: boolean;
}> {
  const hasCustomChannel = await ensureAndroidChannel();
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') {
    return { granted: true, hasCustomChannel };
  }
  const requested = await Notifications.requestPermissionsAsync();
  return { granted: requested.status === 'granted', hasCustomChannel };
}

export async function cancelWeekdayReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    if (item.content.data?.tag === REMINDER_TAG) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function scheduleWeekdayMorningReminders(): Promise<{
  scheduled: boolean;
  reason?: string;
}> {
  try {
    const { granted, hasCustomChannel } = await requestNotificationPermissions();
    if (!granted) {
      return { scheduled: false, reason: 'Notification permission denied.' };
    }

    await cancelWeekdayReminders();

    for (const weekday of WEEKDAYS_MON_TO_FRI) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Anna University Attendance',
          body: 'Good morning! Time to sync your Anna University attendance.',
          data: {
            tag: REMINDER_TAG,
            targetScreen: 'login-sync',
          },
          ...(Platform.OS === 'android' && hasCustomChannel
            ? { channelId: CHANNEL_ID }
            : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: 8,
          minute: 0,
        },
      });
    }

    return { scheduled: true };
  } catch (err) {
    return {
      scheduled: false,
      reason:
        err instanceof Error ? err.message : 'Failed to schedule reminders.',
    };
  }
}

export async function getScheduledReminderCount(): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.filter((item) => item.content.data?.tag === REMINDER_TAG)
    .length;
}
