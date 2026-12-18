import { z } from 'zod';

export const SRS_GRADES = [1, 2, 3, 4] as const;
export type SrsGrade = (typeof SRS_GRADES)[number];
export const GRADE_LABELS: Record<SrsGrade, string> = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };

export const CARD_TYPES = ['vocab', 'kanji', 'grammar', 'sentence'] as const;
export type SrsCardType = (typeof CARD_TYPES)[number];

export const CARD_PHASES = ['new', 'learning', 'review', 'relearning'] as const;
export type SrsCardPhase = (typeof CARD_PHASES)[number];

const isoString = z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'invalid ISO date');

export const SrsCardStateSchema = z.object({
  phase: z.enum(CARD_PHASES),
  due: isoString,
  stability: z.number().min(0),
  difficulty: z.number().min(0).max(10),
  scheduledDays: z.number().min(0),
  learningSteps: z.number().int().min(0),
  reps: z.number().int().min(0),
  lapses: z.number().int().min(0),
  lastReview: isoString.nullable(),
});
export type SrsCardState = z.infer<typeof SrsCardStateSchema>;

/** One synced card: scheduling state plus the metadata needed for last-write-wins merging. */
export const SrsCardRecordSchema = z.object({
  cardId: z.string().min(1).max(128),
  cardType: z.enum(CARD_TYPES),
  card: SrsCardStateSchema,
  suspended: z.boolean(),
  /** Tombstone: the card was removed; kept so the deletion wins over older copies. */
  deleted: z.boolean(),
  updatedAt: isoString,
});
export type SrsCardRecord = z.infer<typeof SrsCardRecordSchema>;

/** Append-only. `id` is globally unique (device id plus a counter or uuid) so replays are idempotent. */
export const ReviewLogEntrySchema = z.object({
  id: z.string().min(1).max(128),
  deviceId: z.string().min(1).max(64),
  cardId: z.string().min(1).max(128),
  grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  phaseBefore: z.enum(CARD_PHASES),
  scheduledDays: z.number().min(0),
  reviewedAt: isoString,
});
export type ReviewLogEntry = z.infer<typeof ReviewLogEntrySchema>;

/** Calendar day key in the learner's local time, "YYYY-MM-DD". */
export const DayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export type DayKey = z.infer<typeof DayKeySchema>;

export interface SrsSnapshot {
  cards: SrsCardRecord[];
  logs: ReviewLogEntry[];
  activityDays: DayKey[];
}
