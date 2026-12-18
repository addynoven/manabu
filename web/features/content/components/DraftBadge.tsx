interface DraftBadgeProps {
  label?: string;
}

/** Marks model-written text that a human has not reviewed yet. */
export function DraftBadge({ label = 'Draft' }: DraftBadgeProps) {
  return (
    <span
      title="Written by a local AI model and not yet reviewed"
      className="px-1.5 py-0.5 rounded border border-accent-gold text-accent-gold text-[10px] font-bold uppercase tracking-wider"
    >
      {label}
    </span>
  );
}
