import type { DayKey } from './model';

const DAY_MS = 86_400_000;

function dayNumber(day: DayKey): number {
  return Date.parse(`${day}T00:00:00Z`) / DAY_MS;
}

export interface StreakSummary {
  current: number;
  longest: number;
}

/** A streak survives until the end of the day after the last active day, so studying today is not required to keep yesterday's streak. */
export function computeStreak(activityDays: Iterable<DayKey>, today: DayKey): StreakSummary {
  const numbers = [...new Set(activityDays)].map(dayNumber).sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous = Number.NEGATIVE_INFINITY;
  for (const day of numbers) {
    run = day === previous + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  const todayNumber = dayNumber(today);
  const alive = previous === todayNumber || previous === todayNumber - 1;
  return { current: alive ? run : 0, longest };
}

export interface DailyGoalProgress {
  done: number;
  goal: number;
  reached: boolean;
}

/** A lesson is roughly eight exercises, so it is worth more than one review. */
export const GOAL_POINTS_PER_LESSON = 10;

export function dailyGoalProgress(reviewsToday: number, lessonsToday: number, goal: number): DailyGoalProgress {
  const done = reviewsToday + lessonsToday * GOAL_POINTS_PER_LESSON;
  return { done, goal, reached: done >= goal };
}
