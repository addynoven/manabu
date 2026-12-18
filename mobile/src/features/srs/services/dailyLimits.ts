import { countToday, dayKeyOf, type SrsSettings, type SrsSnapshot } from '@manabu/core';
import type { CharacterMastery } from '../../progress/models/progress.model';
import { cardIdForMastery } from './cardMapping';

export interface LimitRequest {
  settings: SrsSettings;
  snapshot: SrsSnapshot;
  now: Date;
}

function localOffset(now: Date): number {
  return -now.getTimezoneOffset();
}

export function todaysCounts({ snapshot, now }: Pick<LimitRequest, 'snapshot' | 'now'>) {
  return countToday(snapshot.logs, dayKeyOf(now, localOffset(now)), localOffset(now));
}

/**
 * Applies the daily new/review caps to an already-due list, keeping its order.
 * Cards in learning steps are never capped: they are minutes away and dropping them would strand them.
 */
export function limitDueRecords(records: CharacterMastery[], request: LimitRequest): CharacterMastery[] {
  const today = todaysCounts(request);
  let newRoom = Math.max(0, request.settings.newCardsPerDay - today.newIntroduced);
  let reviewRoom = Math.max(0, request.settings.reviewsPerDay - today.reviewed);
  const cards = new Map(request.snapshot.cards.map(record => [record.cardId, record.card]));

  return records.filter(item => {
    const phase = cards.get(cardIdForMastery(item.character, item.category))?.phase ?? 'new';
    if (phase === 'learning' || phase === 'relearning') return true;
    if (phase === 'new') return newRoom-- > 0;
    return reviewRoom-- > 0;
  });
}
