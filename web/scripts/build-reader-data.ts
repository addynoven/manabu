/**
 * Builds the Reader's offline data from the M1 bundles in ../data/bundles:
 *  - dictionary.json: slim vocab list (id, word, reading, meaning, jlpt)
 *  - stories.json: graded passages of Tatoeba sentences (CC BY 2.0 FR, authors credited)
 * Run: bun run scripts/build-reader-data.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface RawVocab { id: string; word: string; reading: string; meanings: string[]; jlpt: number; pos: string[] }
interface RawSentence { id: string; jp: string; en: string; reading: string; author: string; licence: string }
interface Bundle<T> { items: T[]; links?: Record<string, Array<[string, string]>> }

const BUNDLES_DIR = join(__dirname, '..', '..', 'data', 'bundles');
const OUT_DIR = join(__dirname, '..', 'features', 'reader', 'data');
const SENTENCES_PER_STORY = 6;
const STORIES_PER_LEVEL = 8;
const LEVELS = [5, 4, 3];

const read = <T>(name: string): Bundle<T> => JSON.parse(readFileSync(join(BUNDLES_DIR, name), 'utf8'));

const vocab = read<RawVocab>('vocab.json');
const sentences = read<RawSentence>('sentences.json');
const jlptByVocabId = new Map(vocab.items.map((v) => [v.id, v.jlpt]));

const levelBySentence = new Map<string, number>();
for (const [vocabId, links] of Object.entries(sentences.links ?? {})) {
  const jlpt = jlptByVocabId.get(vocabId);
  if (!jlpt) continue;
  for (const [sentenceId] of links) {
    const known = levelBySentence.get(sentenceId);
    levelBySentence.set(sentenceId, known === undefined ? jlpt : Math.min(known, jlpt));
  }
}

const sentenceById = new Map(sentences.items.map((s) => [s.id, s]));
const stories = LEVELS.flatMap((level) => {
  const pool = [...levelBySentence.entries()]
    .filter(([, lvl]) => lvl === level)
    .map(([id]) => sentenceById.get(id))
    .filter((s): s is RawSentence => !!s && s.jp.length >= 8 && s.jp.length <= 28 && !!s.en)
    .sort((a, b) => Number(a.id) - Number(b.id));
  const stride = Math.max(1, Math.floor(pool.length / (STORIES_PER_LEVEL * SENTENCES_PER_STORY)));
  const picked = pool.filter((_, idx) => idx % stride === 0);
  return Array.from({ length: STORIES_PER_LEVEL }, (_, n) => {
    const slice = picked.slice(n * SENTENCES_PER_STORY, (n + 1) * SENTENCES_PER_STORY);
    return {
      id: `tatoeba-n${level}-${n + 1}`,
      title: `N${level} Reading ${n + 1}`,
      jlpt: level,
      source: 'Tatoeba (CC BY 2.0 FR)',
      credits: [...new Set(slice.map((s) => s.author))],
      sentences: slice.map((s) => ({ jp: s.jp, en: s.en })),
    };
  }).filter((story) => story.sentences.length === SENTENCES_PER_STORY);
});

const dictionary = vocab.items.map((v) => ({
  id: v.id, word: v.word, reading: v.reading, meaning: v.meanings.slice(0, 3).join('; '), jlpt: v.jlpt, pos: v.pos[0] ?? '',
}));

writeFileSync(join(OUT_DIR, 'dictionary.json'), JSON.stringify(dictionary));
writeFileSync(join(OUT_DIR, 'stories.json'), JSON.stringify(stories));
console.log(`dictionary ${dictionary.length}, stories ${stories.length}`);
