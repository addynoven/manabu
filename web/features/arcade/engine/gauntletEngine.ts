import { meaningQuestionFor } from './meaningQuestion';
import { sampleDeck, shuffled, wordsOfKind, type GameWord } from './learnerDeck';
import { seededRandom, seedFromText } from './seededRandom';

export interface GauntletQuestion {
  prompt: string;
  sub: string;
  options: string[];
  correct: string;
  audio?: string;
  /** Present when the question is about one of the learner's review cards. */
  cardId?: string;
}

export interface KanaSource {
  kana: string;
  romaji: string;
}

export const GAUNTLET_KANA_COUNT = 4;
export const GAUNTLET_KANJI_COUNT = 3;
export const GAUNTLET_VOCAB_COUNT = 3;

/**
 * The same day key and the same deck always give the same ten questions, so a restart cannot reroll them.
 * Kana questions are identical for everyone; kanji and vocab come from the learner's due and weak cards.
 */
export function buildGauntletQuestions(input: {
  dayKey: string;
  deck: readonly GameWord[];
  kana: readonly KanaSource[];
}): GauntletQuestion[] {
  const { dayKey, deck, kana } = input;
  const random = seededRandom(seedFromText(dayKey));
  const questions: GauntletQuestion[] = [];

  for (const item of shuffled(kana, random).slice(0, GAUNTLET_KANA_COUNT)) {
    const distractors = shuffled(kana.filter((other) => other.romaji !== item.romaji), random)
      .slice(0, 3)
      .map((other) => other.romaji);
    questions.push({
      prompt: item.kana,
      sub: 'What is the reading of this kana?',
      options: shuffled([item.romaji, ...distractors], random),
      correct: item.romaji,
      audio: item.kana,
    });
  }

  const sections = [
    { kind: 'kanji', count: GAUNTLET_KANJI_COUNT, sub: 'Select the English meaning of this kanji:' },
    { kind: 'vocab', count: GAUNTLET_VOCAB_COUNT, sub: 'What does this mean?' },
  ] as const;
  for (const section of sections) {
    const pool = wordsOfKind(deck, section.kind);
    for (const word of sampleDeck(pool, section.count, random)) {
      const question = meaningQuestionFor(word, pool, random);
      questions.push({
        prompt: question.prompt,
        sub: section.kind === 'vocab' && word.reading ? `Reading: ${word.reading} • ${section.sub}` : section.sub,
        options: question.options,
        correct: question.correct,
        audio: question.speakText,
        cardId: word.fromLearner ? word.cardId : undefined,
      });
    }
  }
  return shuffled(questions, random);
}
