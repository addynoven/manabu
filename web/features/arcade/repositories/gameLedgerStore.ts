import { ledgerForDay, type GameId, type GameLedger } from '../engine/gameRewards';

const LEDGER_PREFIX = 'manabu_game_ledger_';
const HIGH_SCORES_KEY = 'manabu_arcade_highs';
/** Scores the older game screens already wrote; still honoured so nobody loses a record. */
const LEGACY_HIGH_KEYS: Partial<Record<GameId, string>> = {
  catch: 'manabu_arcade_catch_high',
  rain: 'manabu_arcade_rain_high',
  snake: 'manabu_arcade_snake_high',
  survival: 'manabu_arcade_survival_high',
};

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the game still works, it only forgets today's caps.
  }
}

function isLedger(value: unknown): value is GameLedger {
  const candidate = value as Partial<GameLedger> | null;
  return !!candidate
    && typeof candidate.day === 'string'
    && typeof candidate.reviews === 'number'
    && Array.isArray(candidate.reviewedCardIds)
    && typeof candidate.xp === 'number'
    && typeof candidate.gauntletClaimed === 'boolean';
}

export function loadLedger(uid: string | null, day: string): GameLedger {
  const stored = readJson(`${LEDGER_PREFIX}${uid ?? 'guest'}`);
  return ledgerForDay(isLedger(stored) ? stored : null, day);
}

export function saveLedger(uid: string | null, ledger: GameLedger): void {
  writeJson(`${LEDGER_PREFIX}${uid ?? 'guest'}`, ledger);
}

export function loadHighScores(): Partial<Record<GameId, number>> {
  const stored = readJson(HIGH_SCORES_KEY);
  const scores: Partial<Record<GameId, number>> =
    stored && typeof stored === 'object' ? { ...(stored as Partial<Record<GameId, number>>) } : {};
  for (const [game, key] of Object.entries(LEGACY_HIGH_KEYS) as Array<[GameId, string]>) {
    const legacy = Number(localStorage.getItem(key) ?? 0);
    if (Number.isFinite(legacy) && legacy > (scores[game] ?? 0)) scores[game] = legacy;
  }
  return scores;
}

/** Returns true when the score is a new personal best. */
export function submitHighScore(game: GameId, score: number): boolean {
  const scores = loadHighScores();
  if (!(score > (scores[game] ?? 0))) return false;
  writeJson(HIGH_SCORES_KEY, { ...scores, [game]: score });
  return true;
}
