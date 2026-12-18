import type { CoverageResult, ReaderToken } from './reader.types';

/**
 * Known-word coverage: share of word occurrences (dictionary words plus
 * unresolved kanji, which can never be known) whose card the learner owns.
 */
export function computeCoverage(tokens: ReaderToken[], knownIds: ReadonlySet<string>): CoverageResult {
  let knownCount = 0;
  let totalCount = 0;
  const unknownById = new Map<string, NonNullable<ReaderToken['entry']>>();

  for (const token of tokens) {
    if (!token.entry && !token.isUnresolvedKanji) continue;
    totalCount++;
    if (token.entry && knownIds.has(token.entry.id)) {
      knownCount++;
    } else if (token.entry) {
      unknownById.set(token.entry.id, token.entry);
    }
  }

  const percent = totalCount === 0 ? 100 : Math.round((knownCount / totalCount) * 100);
  return { percent, knownCount, totalCount, unknownEntries: [...unknownById.values()] };
}
