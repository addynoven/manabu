import { buildRubySegments, containsKanji } from './furigana';
import type { DictionaryEntry, ReaderToken } from './reader.types';

const MAX_SURFACE_LENGTH = 9;
const SKIPPED_POS = /^(prt|cop|aux|int|unc)/;
const INFLECTING_POS = /^(v1|v5|vs|vk|adj-i)/;

interface IndexedForm {
  entry: DictionaryEntry;
  reading: string;
}

export type DictionaryIndex = Map<string, IndexedForm>;

const isEasier = (candidate: DictionaryEntry, current: DictionaryEntry): boolean =>
  candidate.jlpt > current.jlpt;

function addForm(index: DictionaryIndex, surface: string, form: IndexedForm): void {
  const existing = index.get(surface);
  if (!existing || isEasier(form.entry, existing.entry)) index.set(surface, form);
}

/**
 * Surface-form lookup. Inflecting words are also indexed by their stem so that
 * 食べました still finds 食べる; the stem is the part that carries the kanji.
 */
export function buildDictionaryIndex(entries: DictionaryEntry[]): DictionaryIndex {
  const index: DictionaryIndex = new Map();
  for (const entry of entries) {
    if (!entry.word || SKIPPED_POS.test(entry.pos)) continue;
    const isSingleKana = entry.word.length === 1 && !containsKanji(entry.word);
    if (isSingleKana) continue;
    addForm(index, entry.word, { entry, reading: entry.reading });

    const wordChars = [...entry.word];
    const readingChars = [...entry.reading];
    const hasKanjiStem = wordChars.length > 1 && containsKanji(wordChars[0]);
    if (INFLECTING_POS.test(entry.pos) && hasKanjiStem) {
      addForm(index, wordChars.slice(0, -1).join(''), {
        entry,
        reading: readingChars.slice(0, -1).join(''),
      });
    }
  }
  return index;
}

const KANJI_RUN = /[㐀-鿿々]/;

function startsKnownWord(chars: string[], start: number, index: DictionaryIndex): boolean {
  for (let length = Math.min(MAX_SURFACE_LENGTH, chars.length - start); length >= 1; length--) {
    if (index.has(chars.slice(start, start + length).join(''))) return true;
  }
  return false;
}

export function tokenize(text: string, index: DictionaryIndex): ReaderToken[] {
  const chars = [...text];
  const tokens: ReaderToken[] = [];
  let plain = '';

  const flushPlain = (): void => {
    if (!plain) return;
    tokens.push({ surface: plain, entry: null, segments: [{ text: plain }], isUnresolvedKanji: false });
    plain = '';
  };

  let pos = 0;
  while (pos < chars.length) {
    let matched = false;
    for (let length = Math.min(MAX_SURFACE_LENGTH, chars.length - pos); length >= 1; length--) {
      const surface = chars.slice(pos, pos + length).join('');
      const form = index.get(surface);
      if (!form) continue;
      flushPlain();
      tokens.push({
        surface,
        entry: form.entry,
        segments: buildRubySegments(surface, form.reading),
        isUnresolvedKanji: false,
      });
      pos += length;
      matched = true;
      break;
    }
    if (matched) continue;

    if (KANJI_RUN.test(chars[pos])) {
      flushPlain();
      let end = pos + 1;
      while (end < chars.length && KANJI_RUN.test(chars[end]) && !startsKnownWord(chars, end, index)) end++;
      const surface = chars.slice(pos, end).join('');
      tokens.push({ surface, entry: null, segments: [{ text: surface }], isUnresolvedKanji: true });
      pos = end;
      continue;
    }
    plain += chars[pos];
    pos++;
  }
  flushPlain();
  return tokens;
}
