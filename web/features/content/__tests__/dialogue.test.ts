import { describe, expect, test } from 'bun:test';
import { buildPartnerMessages } from '../models/dialogue';
import type { LessonExercise } from '../models/curriculum';

const base: LessonExercise = { id: 'u1_l1_8', type: 'dialogue', prompt: 'x', correctAnswer: 'y', options: [] };

describe('buildPartnerMessages', () => {
  test('uses the generated partner sentence', () => {
    const exercise = { ...base, dialoguePartner: { id: '42', jp: '元気ですか？', reading: 'げんきですか？', romaji: 'genki desu ka ?', en: 'How are you?' } };
    expect(buildPartnerMessages(exercise)).toEqual([
      { id: 'partner_42', sender: 'partner', japanese: '元気ですか？', kana: 'げんきですか？', english: 'How are you?' },
    ]);
  });

  test('has no canned fallback line', () => {
    expect(buildPartnerMessages(base)).toEqual([]);
  });
});
