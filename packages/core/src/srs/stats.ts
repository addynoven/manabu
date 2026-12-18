import { dayKeyOf } from './limits';
import type { DayKey, ReviewLogEntry, SrsCardRecord } from './model';

export const FORECAST_DAYS = 7;
export const RETENTION_WINDOW_DAYS = 30;
const DAY_MS = 86_400_000;

export interface PhaseCounts {
  new: number;
  learning: number;
  review: number;
}

export interface ForecastDay {
  day: DayKey;
  /** Offset from today: 0 is today (includes anything overdue). */
  offset: number;
  due: number;
}

export interface RetentionEstimate {
  /** Share of recall attempts on review-phase cards that were not "Again", 0 to 1. */
  rate: number;
  sampleSize: number;
}

export interface SrsStats {
  totalCards: number;
  dueNow: number;
  dueToday: number;
  phases: PhaseCounts;
  /** Null until at least one mature-card review is in the log: no guessing. */
  retention: RetentionEstimate | null;
  forecast: ForecastDay[];
}

export interface SrsStatsRequest {
  cards: readonly SrsCardRecord[];
  logs: readonly ReviewLogEntry[];
  now: Date;
  offsetMinutes: number;
}

function isTracked(record: SrsCardRecord): boolean {
  return !record.deleted && !record.suspended;
}

/** Retention counts only review-phase attempts: learning steps are not recall of something already known. */
export function estimateRetention(logs: readonly ReviewLogEntry[], now: Date): RetentionEstimate | null {
  const since = now.getTime() - RETENTION_WINDOW_DAYS * DAY_MS;
  const attempts = logs.filter((log) => log.phaseBefore === 'review' && Date.parse(log.reviewedAt) >= since);
  if (attempts.length === 0) return null;
  const recalled = attempts.filter((log) => log.grade > 1).length;
  return { rate: recalled / attempts.length, sampleSize: attempts.length };
}

export function computeSrsStats({ cards, logs, now, offsetMinutes }: SrsStatsRequest): SrsStats {
  const tracked = cards.filter(isTracked);
  const phases: PhaseCounts = { new: 0, learning: 0, review: 0 };
  const today = dayKeyOf(now, offsetMinutes);
  const forecast: ForecastDay[] = Array.from({ length: FORECAST_DAYS }, (_, offset) => ({
    day: dayKeyOf(new Date(now.getTime() + offset * DAY_MS), offsetMinutes),
    offset,
    due: 0,
  }));

  let dueNow = 0;
  for (const { card } of tracked) {
    if (card.phase === 'new') phases.new += 1;
    else if (card.phase === 'review') phases.review += 1;
    else phases.learning += 1;
    if (card.phase === 'new') continue;
    const dueMs = Date.parse(card.due);
    if (dueMs <= now.getTime()) dueNow += 1;
    const dueDay = dayKeyOf(new Date(dueMs), offsetMinutes);
    const slot = dueDay <= today ? forecast[0] : forecast.find((entry) => entry.day === dueDay);
    if (slot) slot.due += 1;
  }

  return {
    totalCards: tracked.length,
    dueNow,
    dueToday: forecast[0].due,
    phases,
    retention: estimateRetention(logs, now),
    forecast,
  };
}
