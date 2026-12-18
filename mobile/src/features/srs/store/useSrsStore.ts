import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  addCards,
  applyReview,
  dayKeyOf,
  DEFAULT_SRS_SETTINGS,
  emptySnapshot,
  mergeActivityDays,
  mergeCards,
  sanitizeSrsSettings,
  type SrsCardRecord,
  type SrsGrade,
  type SrsSettings,
  type SrsSnapshot,
  type SyncResponse,
} from '@manabu/core';
import { clientStorage } from '../../../core/storage/mmkv';
import type { CharacterMastery } from '../../progress/models/progress.model';
import { cardIdForMastery, cardTypeForCategory, type MasteryCategory } from '../services/cardMapping';
import { migrateMasteryToSnapshot } from '../services/migrateStageState';

function createDeviceId(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `m${Date.now().toString(36)}${random}`.slice(0, 40);
}

function localOffsetMinutes(now: Date): number {
  return -now.getTimezoneOffset();
}

export interface ReviewInput {
  characterKey: string;
  category: MasteryCategory;
  grade: SrsGrade;
  now?: Date;
}

interface SrsState {
  snapshot: SrsSnapshot;
  deviceId: string;
  logCounter: number;
  /** `serverTime` of the last successful sync; null forces a full pull. */
  cursor: string | null;
  /** Latest `updatedAt`/`reviewedAt` already pushed, so each sync sends only new work. */
  pushedThrough: string | null;
  stageMigrationDone: boolean;
  serverStreak: { current: number; longest: number } | null;
  /** Same field names as web's `manabu_srs_settings`: newCardsPerDay, reviewsPerDay, dailyGoal. */
  settings: SrsSettings;

  updateSettings: (patch: Partial<SrsSettings>) => void;
  recordReview: (input: ReviewInput) => SrsCardRecord;
  migrateStageState: (mastery: Record<string, CharacterMastery>, now?: Date) => boolean;
  applySyncResponse: (response: SyncResponse, pushedThrough: string | null) => void;
  resetSrs: () => void;
}

export const useSrsStore = create<SrsState>()(
  persist(
    (set, get) => ({
      snapshot: emptySnapshot(),
      deviceId: createDeviceId(),
      logCounter: 0,
      cursor: null,
      pushedThrough: null,
      stageMigrationDone: false,
      serverStreak: null,
      settings: DEFAULT_SRS_SETTINGS,

      updateSettings: patch => set(state => ({ settings: sanitizeSrsSettings({ ...state.settings, ...patch }) })),

      recordReview: ({ characterKey, category, grade, now = new Date() }) => {
        const { snapshot, deviceId, logCounter } = get();
        const cardId = cardIdForMastery(characterKey, category);
        const withCard = addCards(snapshot, [{ cardId, cardType: cardTypeForCategory(category) }], now);
        const next = applyReview(withCard, {
          cardId,
          grade,
          now,
          deviceId,
          logId: `${deviceId}:${logCounter + 1}`,
          dayKey: dayKeyOf(now, localOffsetMinutes(now)),
        });
        set({ snapshot: next, logCounter: logCounter + 1 });
        return next.cards.find((record) => record.cardId === cardId) as SrsCardRecord;
      },

      migrateStageState: (mastery, now = new Date()) => {
        if (get().stageMigrationDone) return false;
        set(state => ({
          snapshot: migrateMasteryToSnapshot(mastery, now, state.snapshot),
          stageMigrationDone: true,
        }));
        return true;
      },

      applySyncResponse: (response, pushedThrough) =>
        set(state => ({
          snapshot: {
            ...state.snapshot,
            cards: mergeCards(state.snapshot.cards, response.cards),
            activityDays: mergeActivityDays(state.snapshot.activityDays, response.activityDays),
          },
          cursor: response.serverTime,
          pushedThrough,
          serverStreak: response.streak,
        })),

      resetSrs: () =>
        set({ snapshot: emptySnapshot(), cursor: null, pushedThrough: null, logCounter: 0, serverStreak: null }),
    }),
    {
      name: 'manabu_srs_store',
      storage: createJSONStorage(() => clientStorage),
    },
  ),
);
