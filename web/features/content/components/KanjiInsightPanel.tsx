import { DraftBadge } from './DraftBadge';
import { getKanjiInsight } from '../models/kanjiInsights';

interface KanjiInsightPanelProps {
  character: string;
}

/** Radical, building-block components and mnemonic for one kanji; renders nothing for unknown kanji. */
export function KanjiInsightPanel({ character }: KanjiInsightPanelProps) {
  const insight = getKanjiInsight(character);
  if (!insight) return null;
  const hasContent = insight.components.length > 0 || insight.mnemonic;
  if (!hasContent) return null;

  return (
    <section className="flex flex-col gap-2" aria-label="Components and mnemonic">
      <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">COMPONENTS</span>
      {insight.components.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {insight.components.map((component) => (
            <li key={component.char} className="px-2 py-1 rounded border border-border-hairline bg-surface-muted text-sm">
              <span className="font-serif text-text-primary">{component.char}</span>
              {component.name && <span className="ml-1.5 text-xs text-text-secondary">{component.name}</span>}
            </li>
          ))}
        </ul>
      )}
      {insight.mnemonic && (
        <div className="space-y-1">
          {insight.mnemonicStatus !== 'reviewed' && <DraftBadge />}
          <p className="text-sm text-text-secondary leading-relaxed">{insight.mnemonic}</p>
        </div>
      )}
    </section>
  );
}
