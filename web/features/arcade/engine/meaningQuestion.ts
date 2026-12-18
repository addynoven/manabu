import { shuffled, type GameWord, type Random } from './learnerDeck';

export interface MeaningQuestion {
  cardId: string;
  prompt: string;
  promptSub: string;
  correct: string;
  options: string[];
  speakText: string;
  kind: GameWord['kind'];
}

/** Keeps answer choices short: dictionary glosses often list many senses. */
export function shortMeaning(meaning: string): string {
  return meaning.split(';')[0].trim();
}

/** "What does this mean?" with three same-kind distractors, all English, so languages never mix. */
export function meaningQuestionFor(word: GameWord, pool: readonly GameWord[], random: Random): MeaningQuestion {
  const correct = shortMeaning(word.meaning);
  const sameKind = pool.filter((other) => other.kind === word.kind && other.cardId !== word.cardId);
  const distractors = shuffled(sameKind, random)
    .map((other) => shortMeaning(other.meaning))
    .filter((meaning, position, all) => meaning !== correct && all.indexOf(meaning) === position)
    .slice(0, 3);
  return {
    cardId: word.cardId,
    prompt: word.front,
    promptSub: word.reading || (word.kind === 'kanji' ? 'Kanji meaning' : 'Vocabulary meaning'),
    correct,
    options: shuffled([correct, ...distractors], random),
    speakText: word.reading || word.front,
    kind: word.kind,
  };
}
