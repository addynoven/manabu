import type { CreditSource } from '../models/credits.types';

interface CreditSourceCardProps {
  source: CreditSource;
}

export function CreditSourceCard({ source }: CreditSourceCardProps) {
  return (
    <li className="rounded-xl border border-[#17424f] bg-[#00161e] p-5 space-y-2">
      <h2 className="text-lg font-bold text-[#f0f0f0]">{source.name}</h2>
      <p className="text-sm text-[#8fa2aa]">Used for: {source.usedFor}</p>
      <p className="text-sm text-[#f0f0f0]">{source.attribution}</p>
      <p className="text-sm">
        <a className="text-[#38bdf8] underline" href={source.licenceUrl} rel="noopener noreferrer" target="_blank">
          {source.licence}
        </a>
        <span className="text-[#8fa2aa]"> · </span>
        <a className="text-[#38bdf8] underline" href={source.homepage} rel="noopener noreferrer" target="_blank">
          Project page
        </a>
      </p>
    </li>
  );
}
