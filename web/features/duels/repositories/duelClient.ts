import { fetchWithAuth } from '@/core/api/httpClient';

export type DuelGameType = 'kanjiDuel' | 'karuta' | 'shiritori';
export type DuelStatus = 'waiting' | 'live' | 'finished' | 'declined' | 'expired' | 'forfeit';

export interface DuelPlayer {
  uid: string;
  displayName: string;
  avatarEmoji: string;
  beltRank: string;
  hp: number;
  score: number;
}

export interface DuelSubmission {
  playerUid: string;
  round: number;
  correct: boolean;
  reactionMs: number | null;
  timestamp: number;
}

export interface DuelRoundHistory {
  round: number;
  winnerUid: string | null;
  playerAAnswer: boolean;
  playerBAnswer: boolean;
  playerAReactionMs: number | null;
  playerBReactionMs: number | null;
}

export interface LiveRoundHistory {
  round: number;
  mine: { correct: boolean; reactionMs: number | null };
  theirs: { correct: boolean; reactionMs: number | null };
  winner: 'me' | 'them' | 'none';
}

export interface DuelState {
  id: string;
  game: DuelGameType;
  playerA?: DuelPlayer;
  playerB?: DuelPlayer;
  opponent?: {
    uid: string;
    displayName: string;
    avatarEmoji: string;
    beltRank: string;
    level: number;
  };
  status: DuelStatus;
  currentRound?: number;
  totalRounds?: number;
  turnUid?: string;
  turn?: 'me' | 'them';
  turnDeadlineMs?: number | null;
  opponentGone?: boolean;
  result?: {
    winner: 'me' | 'them' | 'draw';
    reason: 'rounds' | 'forfeit' | 'timeout' | 'ended_with_n';
  };
  lastTurnTime?: number;
  submissions?: DuelSubmission[];
  roundHistory?: DuelRoundHistory[];
  words?: Array<{ word: string; by: 'me' | 'them'; timestamp: number }>;
  shiritoriHistory?: {
    word: string;
    kana: string;
    romaji: string;
    english: string;
    byUid: string;
    timestamp: number;
  }[];
  /** Live question-duel fields, as returned by GET /api/v1/duels/[id]. */
  round?: number;
  mySubmitted?: boolean;
  opponentSubmitted?: boolean;
  winsMe?: number;
  winsThem?: number;
  history?: LiveRoundHistory[];
  winnerUid?: string | null;
  winnerReason?: string | null;
  deck?: any;
  createdAt?: number;
  updatedAt?: number;
  serverTime?: number;
}

export function buildCreateDuelBody(target: string, game: DuelGameType, deck?: unknown) {
  return { toUid: target.trim(), game, deck };
}

export class DuelClient {
  async quickMatch(game: DuelGameType, deck?: any) {
    return fetchWithAuth<{ id: string; matched: boolean }>('/api/v1/duels/matchmaking', {
      method: 'POST',
      body: JSON.stringify({ game, deck }),
    });
  }

  async cancelQuickMatch(game: DuelGameType) {
    return fetchWithAuth<{ ok: boolean }>(`/api/v1/duels/matchmaking?game=${game}`, {
      method: 'DELETE',
    });
  }

  /** `target` is a uid or an 8-character friend code; the API resolves codes server-side. */
  async createDuel(target: string, game: DuelGameType, deck?: unknown) {
    return fetchWithAuth<{ id: string }>('/api/v1/duels', {
      method: 'POST',
      body: JSON.stringify(buildCreateDuelBody(target, game, deck)),
    });
  }

  async getDuel(id: string, includeDeck = false) {
    const query = includeDeck ? '?deck=1' : '';
    return fetchWithAuth<{ state: DuelState }>(`/api/v1/duels/${id}${query}`);
  }

  async acceptDuel(id: string) {
    return fetchWithAuth<{ state: DuelState }>(`/api/v1/duels/${id}/accept`, {
      method: 'POST',
    });
  }

  async declineDuel(id: string) {
    return fetchWithAuth<{ ok: boolean }>(`/api/v1/duels/${id}/decline`, {
      method: 'POST',
    });
  }

  /** `choice` is the picked option index or slapped card id; the server decides whether it was correct. */
  async submitAnswer(id: string, round: number, choice: number | string | null, reactionMs: number | null) {
    return fetchWithAuth<{ state: DuelState }>(`/api/v1/duels/${id}/answer`, {
      method: 'POST',
      body: JSON.stringify({ round, choice, reactionMs }),
    });
  }

  async submitShiritoriMove(id: string, word: string, kana?: string) {
    return fetchWithAuth<{ state: DuelState }>(`/api/v1/duels/${id}/move`, {
      method: 'POST',
      body: JSON.stringify({ word, kana }),
    });
  }

  async forfeitDuel(id: string) {
    return fetchWithAuth<{ state: DuelState }>(`/api/v1/duels/${id}/forfeit`, {
      method: 'POST',
    });
  }

  /** `needsDeck` is asked before every poll so the (large) deck is only fetched until it has arrived. */
  pollDuel(
    id: string,
    onUpdate: (state: DuelState) => void,
    intervalMs = 700,
    needsDeck: () => boolean = () => false
  ): () => void {
    let cancelled = false;
    let timer: NodeJS.Timeout | null = null;

    const poll = async () => {
      if (cancelled) return;
      const res = await this.getDuel(id, needsDeck());
      if (cancelled) return;

      if (res.ok && res.data?.state) {
        onUpdate(res.data.state);
        if (res.data.state.status === 'finished' || res.data.state.status === 'forfeit') {
          return;
        }
      }

      if (!cancelled) {
        timer = setTimeout(poll, intervalMs);
      }
    };

    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }
}

export const duelClient = new DuelClient();
