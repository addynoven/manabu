import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { clientStorage } from '../../../core/storage/mmkv';
import { clampReminderTime, type ReminderPreferences } from '../services/reminderPlan';

interface ReminderState extends ReminderPreferences {
  setReviewRemindersEnabled: (enabled: boolean) => void;
  setDailyReminderEnabled: (enabled: boolean) => void;
  setDailyReminderTime: (hour: number, minute: number) => void;
}

export const useReminderStore = create<ReminderState>()(
  persist(
    set => ({
      reviewRemindersEnabled: false,
      dailyReminderEnabled: false,
      dailyReminderHour: 19,
      dailyReminderMinute: 0,
      setReviewRemindersEnabled: enabled => set({ reviewRemindersEnabled: enabled }),
      setDailyReminderEnabled: enabled => set({ dailyReminderEnabled: enabled }),
      setDailyReminderTime: (hour, minute) => {
        const time = clampReminderTime(hour, minute);
        set({ dailyReminderHour: time.hour, dailyReminderMinute: time.minute });
      },
    }),
    { name: 'manabu_reminder_store', storage: createJSONStorage(() => clientStorage) },
  ),
);
