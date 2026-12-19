import type { DuelState, LiveRoundHistory } from '@/features/duels';

export function isDuelOver(state: DuelState | null): boolean {
  return state?.status === 'finished' || state?.status === 'forfeit';
}

/** The server has already scored this round once the match has moved past it. */
export function findFinishedRound(
  state: DuelState | null,
  round: number
): LiveRoundHistory | undefined {
  return state?.history?.find((entry) => entry.round === round);
}

export function describeRoundWinner(entry: LiveRoundHistory | undefined, opponentName: string): string {
  if (!entry) return '';
  if (entry.winner === 'me') return 'You won the round!';
  if (entry.winner === 'them') return `${opponentName} won the round.`;
  return 'Round drawn.';
}

export function describeDuelResult(state: DuelState | null, opponentName: string): string {
  const result = state?.result;
  if (!result) return '';
  if (result.reason === 'forfeit') {
    return result.winner === 'me' ? `${opponentName} left the match. You win.` : 'You forfeited the match.';
  }
  if (result.winner === 'draw') return 'The match ended in a draw.';
  return result.winner === 'me' ? 'You won the match!' : `${opponentName} won the match.`;
}
