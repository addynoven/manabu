import * as wanakana from 'wanakana';

const SMALL_TO_LARGE_KANA: Record<string, string> = {
  ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ',
};
const PURE_HIRAGANA = /^[ぁ-ゖー]+$/;

export class ShiritoriChainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShiritoriChainError';
  }
}

/** The kana a following word must start with. Long vowel marks and small kana map to their sounding kana. */
export function lastKanaOf(reading: string): string {
  const last = reading[reading.length - 1] ?? '';
  if (last === 'ー' && reading.length >= 2) {
    const vowel = wanakana.toRomaji(reading[reading.length - 2]).slice(-1);
    return wanakana.toHiragana(vowel) || reading[reading.length - 2];
  }
  return SMALL_TO_LARGE_KANA[last] ?? last;
}

/**
 * Reading of a submitted word. Kana and romaji are converted on the server; for words
 * written with kanji the server cannot read them, so it requires a pure-hiragana hint.
 * The hint is the one part of the chain a client could still lie about.
 */
export function readingOf(word: string, kanaHint?: string): string {
  const converted = wanakana.toHiragana(word.trim()).replace(/[\s\-_・。、！？]/g, '');
  if (PURE_HIRAGANA.test(converted)) return converted;
  if (kanaHint && PURE_HIRAGANA.test(kanaHint)) return kanaHint;
  throw new ShiritoriChainError('Could not determine the reading of that word, enter it in kana');
}

export function assertContinuesChain(previousReading: string | undefined, reading: string): void {
  if (!previousReading) return;
  const required = lastKanaOf(previousReading);
  if (reading[0] !== required) {
    throw new ShiritoriChainError(`Word must start with「${required}」, but starts with「${reading[0]}」`);
  }
}
