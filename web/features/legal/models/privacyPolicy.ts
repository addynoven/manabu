export interface PrivacySection {
  heading: string;
  paragraphs: string[];
}

export const PRIVACY_LAST_UPDATED = '2026-12-18';

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
  {
    heading: 'What we collect',
    paragraphs: [
      'Account: your email address, display name and a sign-in identifier from Google or email sign-in (handled by Firebase Authentication).',
      'Learning data: your lessons, review history, streaks, XP, friends, friend requests and game scores, so your progress syncs between devices.',
      'Crash reports: if enabled in the build you installed, anonymous crash and error reports are sent to Sentry. They do not include your email or name.',
    ],
  },
  {
    heading: 'What we do not collect',
    paragraphs: [
      'We do not collect your location, contacts, photos, microphone recordings or advertising identifiers. The Android app does not request those permissions.',
      'We do not show ads and we do not sell or share your data for marketing.',
    ],
  },
  {
    heading: 'How we use it',
    paragraphs: [
      'Only to run Manabu: sign you in, schedule your reviews, show friends and leaderboards, and fix crashes.',
      'The app can send local reminder notifications. They are scheduled on your device and only if you turn them on.',
    ],
  },
  {
    heading: 'Where it is stored',
    paragraphs: [
      'Account sign-in is held by Google Firebase. Learning data is stored in a PostgreSQL database and a cache on our hosting providers. Data is encrypted in transit.',
      'Progress is also kept on your device so the app works offline.',
    ],
  },
  {
    heading: 'Deleting your data',
    paragraphs: [
      'In the app go to Settings, then Account and Privacy, then Delete account. This permanently deletes your profile, friends, scores and review history from our servers and from your device.',
      'Scores in past matches are kept only in anonymised form. If you cannot use the app, contact us at the address below and we will delete your account.',
    ],
  },
  {
    heading: 'Children',
    paragraphs: ['Manabu is not directed at children under 13 and we do not knowingly collect their data.'],
  },
  {
    heading: 'Changes and contact',
    paragraphs: [
      'If this policy changes we will update the date above. Questions or deletion requests: open an issue at github.com/addynoven/manabu.',
    ],
  },
];
