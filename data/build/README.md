# Content build pipeline

Open data in, versioned bundles out. See `docs/adr/0002-content-pipeline.md`.

```bash
cd data/build
uv venv .venv && uv pip install -p .venv/bin/python -r requirements.txt   # pykakasi, build time only
.venv/bin/python build.py fetch        # download + verify pinned sources into .cache/ (gitignored)
.venv/bin/python build.py bundles      # vocab, kanji, strokes, sentences + manifest in data/bundles/
python3 -I -m unittest discover -s tests -t .   # content tests (stdlib only, no downloads)
```

| Bundle | Sources |
|---|---|
| `vocab.json` | Waller JLPT lists (`data/vocab/`) joined to JMdict by id, Kanjium pitch |
| `kanji.json` | KANJIDIC2 + KRADFILE, limited to kanji used in vocab |
| `strokes.json` | KanjiVG stroke paths, shipped locally (no CDN) |
| `sentences.json` | Tatoeba sentences with author and per-sentence licence, linked to vocab (plus sentences picked for grammar points) |
| `grammar.json` | 66 curated N5-N3 points (`data/grammar/points.json`) matched by regex to real sentences, with cloze and scramble exercises; explanations drafted by the local model (`data/grammar/drafts.json`) |
| `mnemonics.json` | Kanji mnemonic drafts (`data/kanji/mnemonics.json`) written from KRADFILE components; every entry is `draft` until a human marks it `reviewed` |

Kanji entries carry `radical` (KANJIDIC classical number) and `components` (KRADFILE glyphs with English names).

Drafting (needs the oMLX env, never commit keys): `set -a; . ~/.config/omlx-mac.env; set +a; .venv/bin/python build.py draft grammar|mnemonics`. Drafts are text only; sentences always come from Tatoeba.

Curriculum themes (`themes.json`) use gloss keywords, `wordPattern`, and JMdict `fields` tags (law, comp, med, ...); themed words claim their best-fitting unit before leftovers fill the quota.

Sentences without a named author are dropped (CC BY requires attribution). Output is sorted and compact so hashes are stable.

Attribution: `python3 -I build.py attribution` regenerates `data/ATTRIBUTION.md` and the web `/credits` data from `sources.json` + `credits_extra.json`; the content tests fail when they drift or when a Reader story cites an uncredited source.
