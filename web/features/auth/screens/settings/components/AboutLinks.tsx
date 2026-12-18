import Link from 'next/link';

export function AboutLinks() {
  return (
    <nav aria-label="About Manabu" className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-text-secondary">
      <Link href="/credits" className="underline hover:text-white">
        Data credits and licences
      </Link>
      <Link href="/privacy" className="underline hover:text-white">
        Privacy policy
      </Link>
    </nav>
  );
}
