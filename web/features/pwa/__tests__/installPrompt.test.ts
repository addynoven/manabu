import { describe, expect, test } from 'bun:test';
import { shouldOfferInstall } from '../models/installPrompt';

const base = { hasPromptEvent: true, isStandalone: false, dismissedAt: null, now: 1_000_000_000 };

describe('shouldOfferInstall', () => {
  test('offers when the browser allows it and never dismissed', () => {
    expect(shouldOfferInstall(base)).toBe(true);
  });
  test('stays hidden without a prompt event or when already installed', () => {
    expect(shouldOfferInstall({ ...base, hasPromptEvent: false })).toBe(false);
    expect(shouldOfferInstall({ ...base, isStandalone: true })).toBe(false);
  });
  test('respects the two week dismissal window', () => {
    const day = 86_400_000;
    expect(shouldOfferInstall({ ...base, dismissedAt: base.now - 3 * day })).toBe(false);
    expect(shouldOfferInstall({ ...base, dismissedAt: base.now - 15 * day })).toBe(true);
  });
});
