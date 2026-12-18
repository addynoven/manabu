import kanjiN5 from '@/data/kanji_n5.json';
import vocabN5 from '@/data/vocab_n5.json';
import { kanjiCardId, vocabCardId } from '@manabu/core';
import type { GameWord } from '../engine/learnerDeck';

interface VocabRow { kanji?: string; kana: string; waller_definition?: string }
interface KanjiRow { kanjiChar: string; onyomi?: string[]; kunyomi?: string[]; meanings?: string[] }

function kanaPart(reading: string): string {
  return reading.split(' ').at(-1) ?? reading;
}

/** M1 vocabulary used when the learner has too few cards; these words have no review card behind them. */
export const FALLBACK_WORDS: GameWord[] = [
  ...(vocabN5 as VocabRow[])
    .filter((row) => row.waller_definition)
    .map((row): GameWord => ({
      cardId: vocabCardId(row.kanji || row.kana),
      front: row.kanji || row.kana,
      reading: row.kana,
      meaning: row.waller_definition ?? '',
      kind: 'vocab',
      fromLearner: false,
    })),
  ...(kanjiN5 as KanjiRow[])
    .filter((row) => row.meanings?.length)
    .map((row): GameWord => ({
      cardId: kanjiCardId(row.kanjiChar),
      front: row.kanjiChar,
      reading: [...(row.onyomi ?? []), ...(row.kunyomi ?? [])].map(kanaPart).join('、'),
      meaning: row.meanings?.join(', ') ?? '',
      kind: 'kanji',
      fromLearner: false,
    })),
];
