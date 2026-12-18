import { DEFAULT_SRS_SETTINGS, sanitizeSrsSettings, type DayKey, type SrsSettings } from '@manabu/core';

const SETTINGS_KEY = 'manabu_srs_settings';
const LESSON_LOG_KEY = 'manabu_srs_lesson_log';

function readJson(key: string): unknown {
  if (typeof localStorage === 'undefined') return null;
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function loadSrsSettings(): SrsSettings {
  return sanitizeSrsSettings(readJson(SETTINGS_KEY) ?? DEFAULT_SRS_SETTINGS);
}

export function saveSrsSettings(settings: SrsSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSrsSettings(settings)));
}

type LessonLog = Record<DayKey, string[]>;

function readLessonLog(): LessonLog {
  const raw = readJson(LESSON_LOG_KEY);
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as LessonLog) : {};
}

/** Each lesson counts once per day towards the goal, however often it is replayed. */
export function recordLessonCompletion(day: DayKey, lessonId: string): void {
  const log = readLessonLog();
  const today = log[day] ?? [];
  if (today.includes(lessonId)) return;
  // Older days are never read again, so only keep the last week.
  const recent = Object.fromEntries(Object.entries(log).sort().slice(-6));
  localStorage.setItem(LESSON_LOG_KEY, JSON.stringify({ ...recent, [day]: [...today, lessonId] }));
}

export function lessonsCompletedOn(day: DayKey): number {
  return readLessonLog()[day]?.length ?? 0;
}
