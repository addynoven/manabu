import { z } from 'zod';
import { DayKeySchema, ReviewLogEntrySchema, SrsCardRecordSchema } from '../srs/model';

export const SYNC_MAX_CARDS = 2000;
export const SYNC_MAX_LOGS = 5000;

/** POST /api/v1/srs/sync. `cursor` is the `serverTime` returned by the previous sync, or null for a full pull. */
export const SyncRequestSchema = z.object({
  deviceId: z.string().min(1).max(64),
  cursor: z.string().nullable(),
  cards: z.array(SrsCardRecordSchema).max(SYNC_MAX_CARDS),
  logs: z.array(ReviewLogEntrySchema).max(SYNC_MAX_LOGS),
  activityDays: z.array(DayKeySchema).max(3700),
  /** Learner's local today, so the server evaluates the streak in their timezone. */
  today: DayKeySchema,
});
export type SyncRequest = z.infer<typeof SyncRequestSchema>;

export const SyncResponseSchema = z.object({
  /** Server-merged cards changed since `cursor`. */
  cards: z.array(SrsCardRecordSchema),
  activityDays: z.array(DayKeySchema),
  streak: z.object({ current: z.number().int(), longest: z.number().int() }),
  serverTime: z.string(),
});
export type SyncResponse = z.infer<typeof SyncResponseSchema>;
