import * as Sentry from '@sentry/react-native';

/** Crash reporting is opt-in at build time: without EXPO_PUBLIC_SENTRY_DSN nothing is initialised. */
export function getSentryDsn(): string | null {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();
  return dsn ? dsn : null;
}

export function initErrorReporting(): boolean {
  const dsn = getSentryDsn();
  if (!dsn || __DEV__) return false;
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    enableAutoSessionTracking: true,
  });
  return true;
}

export function reportError(error: unknown): void {
  if (!getSentryDsn()) return;
  Sentry.captureException(error);
}
