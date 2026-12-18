import type { Metadata } from 'next';
import { PrivacyScreen } from '@/features/legal/screens';

export const metadata: Metadata = { title: 'Privacy Policy | Manabu' };

export default function Page() {
  return <PrivacyScreen />;
}
