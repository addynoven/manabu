import type { CreditSource } from '../models/credits.types';

interface CreditSourceCardProps {
  source: CreditSource;
}

export function CreditSourceCard({ source }: CreditSourceCardProps) {
  return (
    <li className="rounded-xl border border-border-hairline bg-surface-container p-5 space-y-2">
      <h2 className="text-lg font-bold text-text-primary">{source.name}</h2>
      <p className="text-sm text-text-secondary">Used for: {source.usedFor}</p>
      <p className="text-sm text-text-primary">{source.attribution}</p>
      <p className="text-sm">
        <a className="text-primary underline" href={source.licenceUrl} rel="noopener noreferrer" target="_blank">
          {source.licence}
        </a>
        <span className="text-text-secondary"> · </span>
        <a className="text-primary underline" href={source.homepage} rel="noopener noreferrer" target="_blank">
          Project page
        </a>
      </p>
    </li>
  );
}
