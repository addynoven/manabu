import type { RubySegment } from './reader.types';

const KANJI = /[㐀-鿿々]/;
const isKanji = (ch: string): boolean => KANJI.test(ch);

export const containsKanji = (text: string): boolean => [...text].some(isKanji);

const katakanaToHiragana = (text: string): string =>
  text.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));

/**
 * Puts the reading only over the kanji of a word: okurigana shared at the
 * start or end of word and reading stay plain (食べる/たべる -> 食[た]べる).
 */
export function buildRubySegments(surface: string, reading: string): RubySegment[] {
  if (!containsKanji(surface)) return [{ text: surface }];

  const chars = [...surface];
  const kana = [...katakanaToHiragana(reading)];

  let prefix = 0;
  while (prefix < chars.length - 1 && !isKanji(chars[prefix]) && chars[prefix] === kana[prefix]) prefix++;

  let suffix = 0;
  while (
    suffix < chars.length - prefix - 1 &&
    !isKanji(chars[chars.length - 1 - suffix]) &&
    katakanaToHiragana(chars[chars.length - 1 - suffix]) === kana[kana.length - 1 - suffix]
  ) {
    suffix++;
  }

  const core = chars.slice(prefix, chars.length - suffix).join('');
  const coreReading = kana.slice(prefix, kana.length - suffix).join('');
  const segments: RubySegment[] = [];
  if (prefix > 0) segments.push({ text: chars.slice(0, prefix).join('') });
  segments.push({ text: core, ruby: coreReading });
  if (suffix > 0) segments.push({ text: chars.slice(chars.length - suffix).join('') });
  return segments;
}
