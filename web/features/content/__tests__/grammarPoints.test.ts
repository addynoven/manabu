import { describe, expect, test } from 'bun:test';
import { GRAMMAR_POINTS, grammarPointsAtLevel, isDraftExplanation } from '../models/grammarPoints';
import { getKanjiInsight } from '../models/kanjiInsights';

describe('grammar points', () => {
  test('covers N5 to N3 with real attributed examples', () => {
    expect(GRAMMAR_POINTS.length).toBeGreaterThanOrEqual(55);
    expect(new Set(GRAMMAR_POINTS.map((point) => point.level))).toEqual(new Set([5, 4, 3]));
    for (const point of GRAMMAR_POINTS) {
      expect(point.examples.length).toBeGreaterThanOrEqual(3);
      expect(point.examples.every((example) => example.author && example.jp.includes(example.span))).toBe(true);
    }
  });

  test('level filter and the Draft flag', () => {
    expect(grammarPointsAtLevel(GRAMMAR_POINTS, 3).every((point) => point.level === 3)).toBe(true);
    expect(grammarPointsAtLevel(GRAMMAR_POINTS, 'all')).toHaveLength(GRAMMAR_POINTS.length);
    expect(isDraftExplanation('draft')).toBe(true);
    expect(isDraftExplanation('missing')).toBe(true);
    expect(isDraftExplanation('reviewed')).toBe(false);
  });
});

describe('kanji insights', () => {
  test('known kanji has named components and a draft mnemonic; unknown is null', () => {
    const insight = getKanjiInsight('日');
    expect(insight?.components[0]?.char).toBe('日');
    expect(insight?.mnemonicStatus).toBe('draft');
    expect(getKanjiInsight('Z')).toBeNull();
  });
});
