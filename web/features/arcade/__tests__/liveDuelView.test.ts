import { describe, it, expect } from 'bun:test';
import type { DuelState } from '@/features/duels';
import {
  describeDuelResult,
  describeRoundWinner,
  findFinishedRound,
  isDuelOver,
} from '../engine/liveDuelView';

const entry = {
  round: 1,
  mine: { correct: true, reactionMs: 900 },
  theirs: { correct: false, reactionMs: null },
  winner: 'me' as const,
};
const state = (patch: Partial<DuelState>): DuelState => ({ id: 'm', game: 'kanjiDuel', status: 'live', ...patch });

describe('live duel view helpers', () => {
  it('detects finished and forfeited matches only', () => {
    expect(isDuelOver(state({ status: 'live' }))).toBe(false);
    expect(isDuelOver(state({ status: 'finished' }))).toBe(true);
    expect(isDuelOver(state({ status: 'forfeit' }))).toBe(true);
    expect(isDuelOver(null)).toBe(false);
  });

  it('finds a scored round and describes its winner', () => {
    const s = state({ history: [entry] });
    expect(findFinishedRound(s, 0)).toBeUndefined();
    expect(describeRoundWinner(findFinishedRound(s, 1), 'Aya')).toBe('You won the round!');
    expect(describeRoundWinner({ ...entry, winner: 'them' }, 'Aya')).toBe('Aya won the round.');
    expect(describeRoundWinner({ ...entry, winner: 'none' }, 'Aya')).toBe('Round drawn.');
  });

  it('describes the result including forfeit', () => {
    expect(describeDuelResult(state({ result: { winner: 'me', reason: 'rounds' } }), 'Aya')).toBe('You won the match!');
    expect(describeDuelResult(state({ result: { winner: 'me', reason: 'forfeit' } }), 'Aya')).toContain('Aya left');
    expect(describeDuelResult(state({ result: { winner: 'draw', reason: 'rounds' } }), 'Aya')).toContain('draw');
  });
});
