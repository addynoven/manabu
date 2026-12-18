import { describe, it, expect } from 'bun:test';
import { buildRubySegments } from '../models/furigana';
import { buildDictionaryIndex, tokenize } from '../models/tokenizer';
import { computeCoverage } from '../models/coverage';
import { splitIntoSentences } from '../models/splitText';
import type { DictionaryEntry } from '../models/reader.types';

const entry = (id: string, word: string, reading: string, pos: string, jlpt = 5): DictionaryEntry => ({
  id, word, reading, meaning: `meaning of ${word}`, jlpt, pos,
});

const DICTIONARY = [
  entry('1', '食べる', 'たべる', 'v1'),
  entry('2', '私', 'わたし', 'pn'),
  entry('3', '学校', 'がっこう', 'n'),
  entry('4', 'は', 'は', 'prt'),
  entry('5', '行く', 'いく', 'v5k-s'),
];
const index = buildDictionaryIndex(DICTIONARY);

describe('buildRubySegments', () => {
  it('keeps okurigana plain', () => {
    expect(buildRubySegments('食べる', 'たべる')).toEqual([
      { text: '食', ruby: 'た' },
      { text: 'べる' },
    ]);
  });
  it('returns kana-only words untouched', () => {
    expect(buildRubySegments('これ', 'これ')).toEqual([{ text: 'これ' }]);
  });
  it('puts the whole reading over a pure kanji word', () => {
    expect(buildRubySegments('学校', 'がっこう')).toEqual([{ text: '学校', ruby: 'がっこう' }]);
  });
});

describe('tokenize', () => {
  it('finds inflected verbs by their stem and keeps unknown text', () => {
    const tokens = tokenize('私は毎日食べました', index);
    const surfaces = tokens.map((t) => t.surface);
    expect(surfaces).toEqual(['私', 'は', '毎日', '食べ', 'ました']);
  });
  it('flags unresolved kanji', () => {
    const tokens = tokenize('猫', index);
    expect(tokens[0].isUnresolvedKanji).toBe(true);
  });
  it('maps a stem match to the dictionary entry', () => {
    const tokens = tokenize('食べた', index);
    expect(tokens[0].entry?.id).toBe('1');
    expect(tokens[0].segments[0]).toEqual({ text: '食', ruby: 'た' });
  });
});

describe('computeCoverage', () => {
  it('counts known cards against all words', () => {
    const tokens = tokenize('私は学校へ行く', index);
    const result = computeCoverage(tokens, new Set(['2']));
    expect(result.totalCount).toBe(3);
    expect(result.knownCount).toBe(1);
    expect(result.percent).toBe(33);
    expect(result.unknownEntries.map((e) => e.id).sort()).toEqual(['3', '5']);
  });
  it('is 100 percent for text without words', () => {
    expect(computeCoverage(tokenize('ええ', index), new Set()).percent).toBe(100);
  });
});

describe('splitIntoSentences', () => {
  it('splits after Japanese sentence enders and drops blanks', () => {
    expect(splitIntoSentences('今日は雨です。\n明日は？晴れ！')).toEqual(['今日は雨です。', '明日は？', '晴れ！']);
  });
});
