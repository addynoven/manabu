import Link from 'next/link';
import { CreditSourceCard } from '../components/CreditSourceCard';
import { CREDITS } from '../models/credits';

export function CreditsScreen() {
  return (
    <main className="min-h-screen bg-background-canvas text-text-primary">
      <div className="mx-auto max-w-3xl space-y-8 px-6 py-12">
        <Link href="/" className="text-sm text-primary underline">
          ← Back to Manabu
        </Link>
        <header className="space-y-3">
          <h1 className="text-3xl font-black">Data credits and licences</h1>
          <p className="text-text-secondary">
            Manabu stands on open data. Dictionary, kanji, stroke, pitch and sentence content below is used under the
            licences shown; ShareAlike data stays under the same licence when you reuse it.
          </p>
        </header>
        <ul className="space-y-4">
          {CREDITS.sources.map((source) => (
            <CreditSourceCard key={source.id} source={source} />
          ))}
        </ul>
        <details className="rounded-xl border border-border-hairline bg-surface-container p-5">
          <summary className="cursor-pointer font-bold">
            Tatoeba contributors ({CREDITS.tatoebaContributors.length})
          </summary>
          <p className="mt-3 text-sm text-text-secondary">{CREDITS.tatoebaContributors.join(', ')}</p>
        </details>
      </div>
    </main>
  );
}
