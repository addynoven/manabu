import fs from 'fs';
import path from 'path';

/** Copies the learner-facing slice of the grammar and kanji bundles into web/data (bundles live in data/bundles). */
const bundleDir = path.resolve(__dirname, '../../data/bundles');
const outDir = path.resolve(__dirname, '../data');

interface GrammarExampleSource { sentenceId: string; jp: string; reading: string; en: string; span: string; author: string; enAuthor: string; licence: string; enId: string }
interface GrammarPointSource { id: string; level: number; pattern: string; meaning: string; formation: string; explanation: string | null; explanationStatus: string; examples: GrammarExampleSource[] }
interface KanjiSource { char: string; radical: number | null; components: Array<{ char: string; name: string | null }> }
interface MnemonicSource { char: string; mnemonic: string; status: string }

function readItems<T>(name: string): T[] {
  return JSON.parse(fs.readFileSync(path.join(bundleDir, `${name}.json`), 'utf8')).items as T[];
}

const grammar = readItems<GrammarPointSource>('grammar').map((point) => ({
  id: point.id,
  level: point.level,
  pattern: point.pattern,
  meaning: point.meaning,
  formation: point.formation,
  explanation: point.explanation,
  explanationStatus: point.explanationStatus,
  examples: point.examples.map(({ sentenceId, jp, reading, en, span, author, enAuthor, licence, enId }) => ({ sentenceId, jp, reading, en, span, author, enAuthor, licence, enId })),
}));

const mnemonics = new Map(readItems<MnemonicSource>('mnemonics').map((entry) => [entry.char, entry]));
const kanjiInsights: Record<string, { radical: number | null; components: Array<{ char: string; name: string | null }>; mnemonic?: string; mnemonicStatus?: string }> = {};
for (const kanji of readItems<KanjiSource>('kanji')) {
  const drafted = mnemonics.get(kanji.char);
  kanjiInsights[kanji.char] = {
    radical: kanji.radical,
    components: kanji.components,
    ...(drafted ? { mnemonic: drafted.mnemonic, mnemonicStatus: drafted.status } : {}),
  };
}

fs.writeFileSync(path.join(outDir, 'grammar.json'), JSON.stringify(grammar), 'utf8');
fs.writeFileSync(path.join(outDir, 'kanjiInsights.json'), JSON.stringify(kanjiInsights), 'utf8');
console.log(`Synced ${grammar.length} grammar points and ${Object.keys(kanjiInsights).length} kanji insights`);
