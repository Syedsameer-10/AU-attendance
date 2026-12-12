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

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily Attendance Sync Reminder',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#38BDF8',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  await ensureAndroidChannel();
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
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
  const granted = await requestNotificationPermissions();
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
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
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
}

export async function getScheduledReminderCount(): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.filter((item) => item.content.data?.tag === REMINDER_TAG)
    .length;
}
