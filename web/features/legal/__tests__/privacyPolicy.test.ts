import { describe, expect, test } from 'bun:test';
import { PRIVACY_SECTIONS } from '../models/privacyPolicy';

describe('privacy policy content', () => {
  const text = PRIVACY_SECTIONS.flatMap((s) => s.paragraphs).join(' ').toLowerCase();

  test('states that location is not collected', () => {
    expect(text).toContain('do not collect your location');
  });

  test('documents in-app account deletion', () => {
    expect(text).toContain('delete account');
  });
});
