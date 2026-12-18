import insightData from '@/data/kanjiInsights.json';

export interface KanjiComponent {
  char: string;
  name: string | null;
}

export interface KanjiInsight {
  radical: number | null;
  components: KanjiComponent[];
  mnemonic?: string;
  mnemonicStatus?: 'draft' | 'reviewed';
}

const INSIGHTS = insightData as Record<string, KanjiInsight>;

export function getKanjiInsight(character: string): KanjiInsight | null {
  return INSIGHTS[character] ?? null;
}
