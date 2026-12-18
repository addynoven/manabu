import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const init = vi.fn();
vi.mock('@sentry/react-native', () => ({ init: (...a: unknown[]) => init(...a), captureException: vi.fn() }));

import { getSentryDsn, initErrorReporting } from '../sentry';

describe('sentry hook', () => {
  const original = process.env.EXPO_PUBLIC_SENTRY_DSN;
  beforeEach(() => init.mockClear());
  afterEach(() => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = original;
  });

  it('is disabled without a DSN', () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    expect(getSentryDsn()).toBeNull();
    expect(initErrorReporting()).toBe(false);
    expect(init).not.toHaveBeenCalled();
  });

  it('ignores a blank DSN', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = '   ';
    expect(getSentryDsn()).toBeNull();
  });
});
