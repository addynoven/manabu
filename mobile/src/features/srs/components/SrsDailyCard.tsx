import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dailyGoalProgress, type SrsSettings } from '@manabu/core';
import { radii, useAppTheme } from '../../../core/theme';
import { useSrsStore } from '../store/useSrsStore';
import { todaysCounts } from '../services/dailyLimits';

type LimitKey = keyof Pick<SrsSettings, 'newCardsPerDay' | 'reviewsPerDay' | 'dailyGoal'>;

const LIMIT_ROWS: ReadonlyArray<{ key: LimitKey; label: string; step: number }> = [
  { key: 'newCardsPerDay', label: 'New cards / day', step: 5 },
  { key: 'reviewsPerDay', label: 'Reviews / day', step: 25 },
  { key: 'dailyGoal', label: 'Daily goal', step: 5 },
];

export function SrsDailyCard() {
  const { colors: theme } = useAppTheme();
  const settings = useSrsStore(state => state.settings);
  const snapshot = useSrsStore(state => state.snapshot);
  const streak = useSrsStore(state => state.serverStreak);
  const updateSettings = useSrsStore(state => state.updateSettings);

  const today = todaysCounts({ snapshot, now: new Date() });
  // Lesson completions are not tracked on mobile yet, so the goal counts reviews only.
  const goal = dailyGoalProgress(today.total, 0, settings.dailyGoal);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.heading, { color: theme.textPrimary }]}>
        Today: {goal.done} / {goal.goal}
        {goal.reached ? ' • goal reached' : ''}
        {streak ? ` • ${streak.current}-day streak` : ''}
      </Text>
      <Text style={[styles.meta, { color: theme.textSecondary }]}>
        {today.newIntroduced}/{settings.newCardsPerDay} new • {today.reviewed}/{settings.reviewsPerDay} reviews
      </Text>
      {LIMIT_ROWS.map(({ key, label, step }) => (
        <View key={key} style={styles.row}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
          <Pressable
            accessibilityLabel={`Decrease ${label}`}
            onPress={() => updateSettings({ [key]: settings[key] - step })}
            style={[styles.stepper, { borderColor: theme.border }]}
          >
            <Text style={{ color: theme.textPrimary }}>−</Text>
          </Pressable>
          <Text style={[styles.value, { color: theme.textPrimary }]}>{settings[key]}</Text>
          <Pressable
            accessibilityLabel={`Increase ${label}`}
            onPress={() => updateSettings({ [key]: settings[key] + step })}
            style={[styles.stepper, { borderColor: theme.border }]}
          >
            <Text style={{ color: theme.textPrimary }}>+</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, marginBottom: 0, padding: 14, borderRadius: radii.lg, borderWidth: 1, gap: 6 },
  heading: { fontSize: 16, fontWeight: '800' },
  meta: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { flex: 1, fontSize: 13 },
  stepper: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 36, textAlign: 'center', fontWeight: '700' },
});
