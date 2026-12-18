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
| `sentences.json` | Tatoeba sentences with author and per-sentence licence, linked to vocab |

Sentences without a named author are dropped (CC BY requires attribution). Output is sorted and compact so hashes are stable.
