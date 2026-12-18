import type { SrsCardRecord } from '@manabu/core';
import type { CharacterMastery } from '../../progress/models/progress.model';
import { useProgressStore } from '../../progress/store/useProgressStore';
import { cardIdForMastery, scheduleOfCard } from './cardMapping';

/** Copies the scheduler's due date and stage onto mastery records, so cards merged from another device show up as due here. */
export function applyCardsToMastery(cards: readonly SrsCardRecord[]): void {
  const byId = new Map(cards.filter(record => !record.deleted).map(record => [record.cardId, record]));
  const { mastery } = useProgressStore.getState();
  const next: Record<string, CharacterMastery> = {};
  let changed = false;
  for (const [key, item] of Object.entries(mastery)) {
    const record = byId.get(cardIdForMastery(item.character || key, item.category));
    if (!record) {
      next[key] = item;
      continue;
    }
    const schedule = scheduleOfCard(record.card);
    if (schedule.nextReviewAt === item.nextReviewAt && schedule.srsStage === item.srsStage) {
      next[key] = item;
      continue;
    }
    next[key] = { ...item, ...schedule };
    changed = true;
  }
  if (changed) useProgressStore.setState({ mastery: next });
}
