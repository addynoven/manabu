import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { indexStrokesBundle } from '../models/localStrokes';

describe('local strokes bundle', () => {
  const bundle = JSON.parse(readFileSync('public/content/strokes.json', 'utf8'));
  const index = indexStrokesBundle(bundle);

  test('indexes kanji by character with ordered stroke paths', () => {
    expect(index.get('日')?.length).toBe(4);
    expect(index.get('日')?.[0].startsWith('M')).toBe(true);
  });

  test('covers the full shipped kanji set', () => {
    expect(index.size).toBeGreaterThan(2000);
  });
});
