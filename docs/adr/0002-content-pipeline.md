# ADR-0002: Content is generated from open data by a versioned build pipeline

**Date**: 2026-12-18
**Status**: accepted
**Deciders**: project owner, content-pipeline worker

## Context

The curriculum was hand-templated: about 324 distinct words stretched over 450 lessons, one explanation template, no real example sentences, and a fake pitch accent (`seq % 3`). Learners cannot trust it and the licences of the underlying dictionaries were never credited.

## Decision

`data/build/` is a stdlib-first Python pipeline. It downloads pinned open datasets (sha256 in `sources.json`), builds deterministic JSON bundles in `data/bundles/` (vocab, kanji, strokes, sentences, plus a hashed `manifest.json`), and then generates `data/units/units.json` from those bundles. Bundles and units are committed, so CI and the apps never download anything.

Inputs: JMdict + KANJIDIC2 + KRADFILE (jmdict-simplified, CC BY-SA 4.0 / EDRDG), JLPT levels from the existing Waller lists in `data/vocab/`, KanjiVG (CC BY-SA 3.0), Kanjium pitch accent (CC BY-SA 4.0), Tatoeba sentences (CC BY 2.0 FR or CC0).

## Alternatives Considered

### Fetch data at app runtime or from a CDN
- **Pros**: no repo growth.
- **Cons**: offline use breaks, availability depends on third parties, content cannot be tested.
- **Why not**: the app must work offline and content must be testable in CI.

### Generate exercises with an LLM
- **Pros**: fluent prose.
- **Cons**: unverifiable, can invent Japanese, licence unclear.
- **Why not**: every sentence must be a real, attributable Tatoeba sentence.

## Consequences

### Positive
- Every word, reading, pitch and sentence is traceable to a source and licence; CI checks bundle hashes and attribution.
- Regenerating is deterministic; a content change is a reviewable diff.

### Negative
- About 10 MB of bundles in git; sentence selection is heuristic (shortest usable sentence).
- Sentences without a named Tatoeba author are dropped, because CC BY needs attribution.

### Risks
- Upstream drift: sources are hash-pinned, so an upstream change fails the fetch until someone runs `--repin` and reviews the diff.
- CC BY-SA obligations: the credits page and `ATTRIBUTION.md` must stay in step with `sources.json` (checked in CI).
