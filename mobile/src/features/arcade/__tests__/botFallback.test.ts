import { describe, it, expect } from 'bun:test';
import { BOT_FALLBACK_SECONDS, shouldFallBackToBot } from '../lib/botFallback';

describe('bot fallback', () => {
  it('waits for a human until the window has passed', () => {
    expect(shouldFallBackToBot(1000, 1000 + (BOT_FALLBACK_SECONDS - 1) * 1000)).toBe(false);
    expect(shouldFallBackToBot(1000, 1000 + BOT_FALLBACK_SECONDS * 1000)).toBe(true);
  });
});
