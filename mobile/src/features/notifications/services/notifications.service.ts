import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  planReviewsDueReminder,
  reviewsDueMessage,
  type ReminderPreferences,
} from './reminderPlan';
import type { CharacterMastery } from '../../progress/models/progress.model';

const REVIEWS_DUE_ID = 'manabu-reviews-due';
const DAILY_REMINDER_ID = 'manabu-daily-reminder';
const CHANNEL_ID = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Study reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/** Asks for permission only when the learner turns a reminder on (Android 13+ prompt). */
export async function requestReminderPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

async function scheduleReviewsDue(mastery: Record<string, CharacterMastery>): Promise<void> {
  const plan = planReviewsDueReminder(mastery, new Date());
  if (!plan) return;
  await Notifications.scheduleNotificationAsync({
    identifier: REVIEWS_DUE_ID,
    content: { ...reviewsDueMessage(plan.dueCount), data: { route: '/review' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: plan.fireAt, channelId: CHANNEL_ID },
  });
}

async function scheduleDaily(preferences: ReminderPreferences): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID,
    content: {
      title: 'Daily Japanese 🌸',
      body: 'Keep your streak alive with a quick lesson.',
      data: { route: '/' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: preferences.dailyReminderHour,
      minute: preferences.dailyReminderMinute,
      channelId: CHANNEL_ID,
    },
  });
}

/** Idempotent: cancels both reminders, then re-creates whichever the learner has enabled. */
export async function syncReminders(
  preferences: ReminderPreferences,
  mastery: Record<string, CharacterMastery>,
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(REVIEWS_DUE_ID);
  await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);

  const anyEnabled = preferences.reviewRemindersEnabled || preferences.dailyReminderEnabled;
  if (!anyEnabled) return;
  const granted = (await Notifications.getPermissionsAsync()).granted;
  if (!granted) return;

  await ensureChannel();
  if (preferences.reviewRemindersEnabled) await scheduleReviewsDue(mastery);
  if (preferences.dailyReminderEnabled) await scheduleDaily(preferences);
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
