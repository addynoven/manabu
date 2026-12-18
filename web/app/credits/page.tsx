import type { Metadata } from 'next';
import { CreditsScreen } from '@/features/credits/screens';

export const metadata: Metadata = { title: 'Data credits and licences | Manabu' };

export default function Page() {
  return <CreditsScreen />;
}
