import type { SrsCardState } from './model';

/** Display stage 1-9 (1-4 Apprentice, 5-6 Guru, 7 Master, 8 Enlightened, 9 Burned), derived from FSRS stability. */
const STABILITY_STAGE_FLOORS = [0, 3, 7, 14, 30, 60, 120, 240] as const;

export function stageOfCard(card: SrsCardState): number {
  if (card.phase === 'new' || card.phase === 'learning') return 1;
  if (card.phase === 'relearning') return 2;
  let stage = 2;
  for (const floor of STABILITY_STAGE_FLOORS) {
    if (card.stability >= floor) stage += 1;
  }
  return Math.min(9, stage);
}
