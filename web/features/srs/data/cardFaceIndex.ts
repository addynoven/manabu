import type { CardFace, CardFaceIndex } from '@manabu/core';
import { grammarCardFace, grammarCardId, kanjiCardId, vocabCardId } from '@manabu/core';

interface VocabEntry {
  kanji: string;
  kana: string;
  waller_definition: string;
}
interface KanjiEntry {
  kanjiChar: string;
  onyomi: string[];
  kunyomi: string[];
  meanings: string[];
}
interface ExerciseEntry {
  id: string;
  character?: string;
  prompt?: string;
  subPrompt?: string;
  correctAnswer?: string;
}
interface GrammarEntry {
  id: string;
  pattern: string;
  formation: string;
  meaning: string;
}
interface CurriculumUnit {
  lessons: Array<{ exercises: ExerciseEntry[] }>;
}

/** Literal paths so the bundler can split each dictionary into its own chunk. */
const DICTIONARY_LOADERS = [
  () => import('@/data/vocab_n5.json'), () => import('@/data/kanji_n5.json'),
  () => import('@/data/vocab_n4.json'), () => import('@/data/kanji_n4.json'),
  () => import('@/data/vocab_n3.json'), () => import('@/data/kanji_n3.json'),
  () => import('@/data/vocab_n2.json'), () => import('@/data/kanji_n2.json'),
  () => import('@/data/vocab_n1.json'), () => import('@/data/kanji_n1.json'),
];

/** Readings look like "nichi ニチ"; the learner needs the kana part. */
function kanaReading(reading: string): string {
  return reading.split(' ').at(-1) ?? reading;
}

function kanjiFace(entry: KanjiEntry): CardFace {
  const readings = [...entry.onyomi, ...entry.kunyomi].map(kanaReading);
  return { front: entry.kanjiChar, reading: readings.join('、'), meaning: entry.meanings.join(', ') };
}

function legacyExerciseFace(exercise: ExerciseEntry): CardFace {
  const front = exercise.character || exercise.correctAnswer || exercise.prompt || exercise.id;
  const reading = exercise.subPrompt ? exercise.subPrompt.split('•')[0].trim() : '';
  const meaning = exercise.prompt && exercise.prompt !== front ? exercise.prompt : exercise.correctAnswer ?? '';
  return { front, reading, meaning };
}

export interface CardContent {
  faces: CardFaceIndex;
  /** Kanji characters that have a kanji card face, so lessons can add them. */
  kanjiCharacters: ReadonlySet<string>;
}

let cached: Promise<CardContent> | null = null;

async function buildCardContent(): Promise<CardContent> {
  const faces = new Map<string, CardFace>();
  const kanjiCharacters = new Set<string>();

  const [curriculum, grammar, ...levels] = await Promise.all([
    import('@/data/curriculum.json'),
    import('@/data/grammar.json'),
    ...DICTIONARY_LOADERS.map((load) => load()),
  ]);

  for (const unit of curriculum.default as unknown as CurriculumUnit[]) {
    for (const lesson of unit.lessons) {
      for (const exercise of lesson.exercises) {
        if (!faces.has(exercise.id)) faces.set(exercise.id, legacyExerciseFace(exercise));
      }
    }
  }

  for (const point of grammar.default as unknown as GrammarEntry[]) {
    faces.set(grammarCardId(point.id), grammarCardFace(point));
  }

  levels.forEach((module, position) => {
    const isVocab = position % 2 === 0;
    if (isVocab) {
      for (const word of module.default as VocabEntry[]) {
        const face: CardFace = { front: word.kanji || word.kana, reading: word.kana, meaning: word.waller_definition };
        for (const spelling of new Set([word.kanji, word.kana].filter(Boolean))) {
          const id = vocabCardId(spelling);
          if (!faces.has(id)) faces.set(id, face);
        }
      }
      return;
    }
    for (const entry of module.default as KanjiEntry[]) {
      faces.set(kanjiCardId(entry.kanjiChar), kanjiFace(entry));
      kanjiCharacters.add(entry.kanjiChar);
    }
  });

  return { faces, kanjiCharacters };
}

/** Lazy and cached: the dictionaries are large, so they load on first use only. */
export function loadCardContent(): Promise<CardContent> {
  cached ??= buildCardContent();
  return cached;
}
