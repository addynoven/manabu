import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useReminderStore } from '../store/useReminderStore';
import { useProgressStore } from '../../progress/store/useProgressStore';
import { syncReminders } from '../services/notifications.service';

/** Re-plans reminders when prefs change or the app goes to background, and routes notification taps. */
export function useReminderSync(): void {
  const router = useRouter();
  const preferences = useReminderStore();

  useEffect(() => {
    const resync = () =>
      syncReminders(useReminderStore.getState(), useProgressStore.getState().mastery).catch(() => {});
    resync();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') resync();
    });
    return () => subscription.remove();
  }, [
    preferences.reviewRemindersEnabled,
    preferences.dailyReminderEnabled,
    preferences.dailyReminderHour,
    preferences.dailyReminderMinute,
  ]);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const route = response.notification.request.content.data?.route;
      if (route === '/review' || route === '/') router.push(route);
    });
    return () => subscription.remove();
  }, [router]);
}
