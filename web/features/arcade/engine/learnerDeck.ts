export type GameWordKind = 'vocab' | 'kanji';

/** One thing a game can ask about. `cardId` is the SRS card it belongs to, so results can be written back. */
export interface GameWord {
  cardId: string;
  front: string;
  reading: string;
  meaning: string;
  kind: GameWordKind;
  /** False for words that only come from the M1 vocabulary fallback and have no review card. */
  fromLearner: boolean;
}

/** The slice of an SRS card the games need; structurally matches the review queue's items. */
export interface LearnerCardInput {
  id: string;
  kanji: string;
  kana: string;
  meaning: string;
  dueAt: number;
  stability?: number;
  reps?: number;
}

export type Random = () => number;

/** Cards whose stability is below this many days count as weak even when they are not due. */
const WEAK_STABILITY_DAYS = 7;
const MAX_FALLBACK_PER_KIND = 60;

function kindOfCard(cardId: string): GameWordKind | null {
  if (cardId.startsWith('vocab:')) return 'vocab';
  if (cardId.startsWith('kanji:')) return 'kanji';
  return null;
}

function priorityOf(card: LearnerCardInput, nowMs: number): number {
  if (card.dueAt <= nowMs) return 0;
  const isWeak = (card.reps ?? 0) > 0 && (card.stability ?? Infinity) < WEAK_STABILITY_DAYS;
  return isWeak ? 1 : 2;
}

/** Learner cards first (due, then weak, then the rest), then the fallback words that are not already cards. */
export function buildLearnerDeck(input: {
  cards: readonly LearnerCardInput[];
  fallback: readonly GameWord[];
  nowMs: number;
}): GameWord[] {
  const { cards, fallback, nowMs } = input;
  const playable = cards.filter((card) => kindOfCard(card.id) && card.kanji && card.meaning);
  const ranked = [...playable].sort(
    (a, b) => priorityOf(a, nowMs) - priorityOf(b, nowMs) || a.dueAt - b.dueAt,
  );
  const learnerWords: GameWord[] = ranked.map((card) => ({
    cardId: card.id,
    front: card.kanji,
    reading: card.kana,
    meaning: card.meaning,
    kind: kindOfCard(card.id) as GameWordKind,
    fromLearner: true,
  }));
  const owned = new Set(learnerWords.map((word) => word.cardId));
  const unowned = fallback.filter((word) => !owned.has(word.cardId));
  const extras = (['vocab', 'kanji'] as const).flatMap((kind) =>
    unowned.filter((word) => word.kind === kind).slice(0, MAX_FALLBACK_PER_KIND),
  );
  return [...learnerWords, ...extras];
}

export function shuffled<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Takes `count` words biased to the front of the deck (the due and weak ones), in random order. */
export function sampleDeck<T>(deck: readonly T[], count: number, random: Random): T[] {
  const window = deck.slice(0, Math.max(count * 2, count));
  return shuffled(window, random).slice(0, count);
}

export function wordsOfKind(deck: readonly GameWord[], kind: GameWordKind): GameWord[] {
  return deck.filter((word) => word.kind === kind);
}

export function isReviewableCardId(cardId: string): boolean {
  return kindOfCard(cardId) !== null;
}
