import grammarData from '@/data/grammar.json';

export interface GrammarPointExample {
  sentenceId: string;
  jp: string;
  reading: string;
  en: string;
  span: string;
  author: string;
  enAuthor: string;
  licence: string;
  enId: string;
}

export type ExplanationStatus = 'draft' | 'reviewed' | 'missing';

export interface GrammarPoint {
  id: string;
  level: 5 | 4 | 3;
  pattern: string;
  meaning: string;
  formation: string;
  explanation: string | null;
  explanationStatus: ExplanationStatus;
  examples: GrammarPointExample[];
}

export const GRAMMAR_POINTS = grammarData as GrammarPoint[];

export function grammarPointsAtLevel(points: readonly GrammarPoint[], level: number | 'all'): GrammarPoint[] {
  return level === 'all' ? [...points] : points.filter((point) => point.level === level);
}

/** Only human-reviewed text loses the Draft flag; anything else is shown as Draft. */
export function isDraftExplanation(status: ExplanationStatus): boolean {
  return status !== 'reviewed';
}
