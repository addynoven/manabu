import React from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { useAppTheme } from '../../../core/theme/useThemeStore';
import { useReminderStore } from '../../notifications/store/useReminderStore';
import { requestReminderPermission } from '../../notifications/services/notifications.service';
import { styles } from './settingsStyles';

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function RemindersSection() {
  const { colors } = useAppTheme();
  const reminders = useReminderStore();

  /** Turning a reminder on asks for notification permission first; stays off if denied. */
  const toggleWithPermission = async (enable: boolean, apply: (enabled: boolean) => void) => {
    if (!enable) return apply(false);
    const granted = await requestReminderPermission();
    if (!granted) {
      Alert.alert('Notifications are off', 'Enable notifications for Manabu in system settings.');
      return;
    }
    apply(true);
  };

  const shiftDailyHour = (delta: number) =>
    reminders.setDailyReminderTime((reminders.dailyReminderHour + delta + 24) % 24, reminders.dailyReminderMinute);

  return (
    <>
      <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>Reminders</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>Reviews due</Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              Notify me when reviews are ready
            </Text>
          </View>
          <Switch
            value={reminders.reviewRemindersEnabled}
            onValueChange={value => toggleWithPermission(value, reminders.setReviewRemindersEnabled)}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>
        <View style={[styles.separator, { backgroundColor: colors.border }]} />
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>Daily reminder</Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              At {formatTime(reminders.dailyReminderHour, reminders.dailyReminderMinute)}
            </Text>
          </View>
          <Switch
            value={reminders.dailyReminderEnabled}
            onValueChange={value => toggleWithPermission(value, reminders.setDailyReminderEnabled)}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>
        {reminders.dailyReminderEnabled && (
          <View style={styles.row}>
            <Pressable onPress={() => shiftDailyHour(-1)} accessibilityLabel="Earlier by one hour" hitSlop={8}>
              <Text style={[styles.rowLabel, { color: colors.primary }]}>− 1h</Text>
            </Pressable>
            <Pressable onPress={() => shiftDailyHour(1)} accessibilityLabel="Later by one hour" hitSlop={8}>
              <Text style={[styles.rowLabel, { color: colors.primary }]}>+ 1h</Text>
            </Pressable>
          </View>
        )}
      </View>
    </>
  );
}
