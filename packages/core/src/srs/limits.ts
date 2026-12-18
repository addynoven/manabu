import { isLeech } from './engine';
import type { DayKey, ReviewLogEntry, SrsCardRecord } from './model';

export interface DailyLimits {
  newCardsPerDay: number;
  reviewsPerDay: number;
}
export const DEFAULT_DAILY_LIMITS: DailyLimits = { newCardsPerDay: 20, reviewsPerDay: 200 };
export const DEFAULT_DAILY_GOAL = 20;

export interface SrsSettings extends DailyLimits {
  /** Points per day: one per review, `GOAL_POINTS_PER_LESSON` per completed lesson. */
  dailyGoal: number;
}
export const DEFAULT_SRS_SETTINGS: SrsSettings = { ...DEFAULT_DAILY_LIMITS, dailyGoal: DEFAULT_DAILY_GOAL };

const SETTING_BOUNDS = { newCardsPerDay: [0, 200], reviewsPerDay: [0, 2000], dailyGoal: [1, 500] } as const;

/** Accepts untrusted storage content; anything invalid falls back to the default for that field. */
export function sanitizeSrsSettings(raw: unknown): SrsSettings {
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const result = { ...DEFAULT_SRS_SETTINGS };
  for (const key of Object.keys(SETTING_BOUNDS) as Array<keyof typeof SETTING_BOUNDS>) {
    const value = source[key];
    const [min, max] = SETTING_BOUNDS[key];
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = Math.min(max, Math.max(min, Math.round(value)));
  }
  return result;
}

/** Local calendar day of an instant; `offsetMinutes` is `-getTimezoneOffset()` of the learner's device. */
export function dayKeyOf(instant: Date | string, offsetMinutes: number): DayKey {
  const shifted = new Date(new Date(instant).getTime() + offsetMinutes * 60_000);
  return shifted.toISOString().slice(0, 10);
}

export interface TodayCounts {
  newIntroduced: number;
  reviewed: number;
  total: number;
}

export function countToday(logs: readonly ReviewLogEntry[], today: DayKey, offsetMinutes: number): TodayCounts {
  const counts: TodayCounts = { newIntroduced: 0, reviewed: 0, total: 0 };
  for (const log of logs) {
    if (dayKeyOf(log.reviewedAt, offsetMinutes) !== today) continue;
    counts.total += 1;
    if (log.phaseBefore === 'new') counts.newIntroduced += 1;
    else if (log.phaseBefore === 'review') counts.reviewed += 1;
  }
  return counts;
}

export interface SessionRequest {
  cards: readonly SrsCardRecord[];
  now: Date;
  limits: DailyLimits;
  today: TodayCounts;
}

function isActive(record: SrsCardRecord): boolean {
  return !record.deleted && !record.suspended && !isLeech(record.card);
}

const byDueDate = (a: SrsCardRecord, b: SrsCardRecord) => Date.parse(a.card.due) - Date.parse(b.card.due);

/** Order: learning steps first (never capped, they are minutes away), then due reviews up to the cap, then new cards up to the cap. */
export function buildSession({ cards, now, limits, today }: SessionRequest): SrsCardRecord[] {
  const due = cards.filter((record) => isActive(record) && Date.parse(record.card.due) <= now.getTime());
  const inLearning = due.filter((r) => r.card.phase === 'learning' || r.card.phase === 'relearning').sort(byDueDate);
  const reviews = due.filter((r) => r.card.phase === 'review').sort(byDueDate);
  const fresh = cards.filter((r) => isActive(r) && r.card.phase === 'new').sort(byDueDate);

  const reviewRoom = Math.max(0, limits.reviewsPerDay - today.reviewed);
  const newRoom = Math.max(0, limits.newCardsPerDay - today.newIntroduced);
  return [...inLearning, ...reviews.slice(0, reviewRoom), ...fresh.slice(0, newRoom)];
}
