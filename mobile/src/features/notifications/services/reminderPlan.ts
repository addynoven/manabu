import type { CharacterMastery } from '../../progress/models/progress.model';
import { isItemDue } from '../../review/services/srsEngine';

export interface ReminderPreferences {
  reviewRemindersEnabled: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderHour: number;
  dailyReminderMinute: number;
}

export interface ReviewsDueReminder {
  fireAt: Date;
  dueCount: number;
}

/** Never nag more often than this after items become due. */
const MIN_LEAD_MS = 60_000;

/**
 * Picks when to tell the learner reviews are waiting.
 * Already-due items fire shortly after "now"; otherwise we wait for the earliest upcoming item.
 * Returns null when nothing is scheduled to come due, so no notification is queued.
 */
export function planReviewsDueReminder(
  mastery: Record<string, CharacterMastery>,
  now: Date,
): ReviewsDueReminder | null {
  const items = Object.values(mastery);
  const dueNow = items.filter(item => isItemDue(item, now)).length;
  if (dueNow > 0) {
    return { fireAt: new Date(now.getTime() + MIN_LEAD_MS), dueCount: dueNow };
  }

  const upcomingTimes = items
    .filter(item => item.srsStage !== 'burned' && item.nextReviewAt)
    .map(item => new Date(item.nextReviewAt as string).getTime())
    .filter(time => Number.isFinite(time) && time > now.getTime());
  if (upcomingTimes.length === 0) return null;

  const earliest = Math.min(...upcomingTimes);
  const dueByThen = upcomingTimes.filter(time => time <= earliest).length;
  return { fireAt: new Date(earliest), dueCount: dueByThen };
}

export function clampReminderTime(hour: number, minute: number): { hour: number; minute: number } {
  const clamp = (value: number, max: number) =>
    Number.isFinite(value) ? Math.min(Math.max(Math.trunc(value), 0), max) : 0;
  return { hour: clamp(hour, 23), minute: clamp(minute, 59) };
}

export function reviewsDueMessage(dueCount: number): { title: string; body: string } {
  const noun = dueCount === 1 ? 'review is' : 'reviews are';
  return {
    title: 'Time to review 📚',
    body: `${dueCount} ${noun} waiting. A few minutes keeps your memory sharp.`,
  };
}
