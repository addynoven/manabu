"""Orchestrates source -> versioned JSON bundles with a hashed manifest."""

from __future__ import annotations

import bisect
import hashlib
from pathlib import Path
from typing import Any

from . import sentences as tatoeba
from .jsonio import read_json, write_json
from .grammar import EXAMPLES_PER_POINT, build_grammar_entries, load_grammar_inputs, select_grammar_sentence_ids
from .kanji import build_kanji_entries, is_kanji, kanji_in_words
from .mnemonics import build_mnemonic_entries
from .paths import BUNDLE_DIR, CACHE_DIR, REPO_ROOT
from .pitch import parse_accents
from .readings import SentenceReader
from .sources import load_sources
from .strokes import build_stroke_entries
from .vocab import build_vocab_entries, load_jlpt_levels

BUNDLE_SCHEMA_VERSION = 1
SENTENCES_PER_WORD = 3


def _unpacked(source_id: str, pattern: str) -> Path:
    matches = sorted((CACHE_DIR / source_id / "unpacked").rglob(pattern))
    if not matches:
        raise FileNotFoundError(f"{source_id}: no file matching {pattern}; run `build.py fetch` first")
    return matches[0]


def _scan_candidates(words: list[dict[str, Any]], texts: dict[str, str]) -> dict[str, list[tuple[str, str]]]:
    """Fallback for words JMdict has no example for: substring scan over all sentences."""
    ids = list(texts)
    joined = "\n".join(texts[sid] for sid in ids)
    starts: list[int] = []
    offset = 0
    for sid in ids:
        starts.append(offset)
        offset += len(texts[sid]) + 1
    found: dict[str, list[tuple[str, str]]] = {}
    for word in words:
        surface = word["word"]
        if not any(is_kanji(char) for char in surface):
            continue
        hits: list[tuple[str, str]] = []
        position = joined.find(surface)
        while position != -1 and len(hits) < 20:
            index = bisect.bisect_right(starts, position) - 1
            hits.append((ids[index], surface))
            position = joined.find(surface, starts[index] + len(texts[ids[index]]) + 1)
        found[word["id"]] = hits
    return found


def build_sentence_bundle(words: list[dict[str, Any]], jmdict: dict[str, Any]) -> dict[str, Any]:
    cc0 = tatoeba.load_cc0_ids(_unpacked("tatoeba-cc0", "sentences_CC0.csv"))
    japanese = tatoeba.load_authored(_unpacked("tatoeba-jpn", "*.tsv"))
    links = tatoeba.load_links(_unpacked("tatoeba-links", "*.tsv"))
    english_ids = {eid for sid in japanese for eid in links.get(sid, [])}
    english = tatoeba.load_authored(_unpacked("tatoeba-eng", "*.tsv"), wanted=english_ids)

    teachable = {sid: text for sid, (text, _) in japanese.items() if tatoeba.is_teachable_japanese(text)}
    translated = {
        sid: found
        for sid in teachable
        if (found := tatoeba.pick_translation(sid, links, english)) is not None
    }
    pool = {sid: teachable[sid] for sid in translated}

    vocab_ids = {word["id"] for word in words}
    candidates = tatoeba.example_links_from_jmdict(jmdict, vocab_ids)
    needs_scan = [w for w in words if len([c for c in candidates.get(w["id"], []) if c[0] in pool]) < 2]
    for word_id, hits in _scan_candidates(needs_scan, pool).items():
        candidates.setdefault(word_id, []).extend(hits)

    reader = SentenceReader()
    sentence_items: dict[str, dict[str, Any]] = {}
    word_links: dict[str, list[list[str]]] = {}
    for word in words:
        usable = [(sid, surface) for sid, surface in candidates.get(word["id"], []) if sid in pool]
        usable = list(dict.fromkeys(usable))
        usable.sort(key=lambda pair: (len(pool[pair[0]]), int(pair[0])))
        for sid, surface in usable[:SENTENCES_PER_WORD]:
            if surface not in pool[sid]:
                continue
            if sid not in sentence_items:
                try:
                    sentence_items[sid] = _sentence_item(sid, japanese, translated, cc0, reader)
                except ValueError:
                    continue  # tokeniser rewrote characters; chunks would not rejoin to the sentence
            word_links.setdefault(word["id"], []).append([sid, surface])

    points, _ = load_grammar_inputs()
    for sid in sorted(select_grammar_sentence_ids(points, pool, EXAMPLES_PER_POINT), key=int):
        if sid in sentence_items:
            continue
        try:
            sentence_items[sid] = _sentence_item(sid, japanese, translated, cc0, reader)
        except ValueError:
            continue  # tokeniser rewrote characters; chunks would not rejoin to the sentence

    return {
        "items": sorted(sentence_items.values(), key=lambda item: int(item["id"])),
        "links": word_links,
    }


def _sentence_item(
    sid: str,
    japanese: dict[str, tuple[str, str]],
    translated: dict[str, tuple[str, str, str]],
    cc0: set[str],
    reader: SentenceReader,
) -> dict[str, Any]:
    text, author = japanese[sid]
    english_id, english_text, english_author = translated[sid]
    return {
        "id": sid,
        "jp": text,
        "en": english_text,
        "enId": english_id,
        "author": author,
        "enAuthor": english_author,
        "licence": tatoeba.licence_for(sid, cc0),
        "enLicence": tatoeba.licence_for(english_id, cc0),
        **reader.read(text),
    }


def build_all() -> dict[str, Any]:
    jmdict = read_json(_unpacked("jmdict-examples", "*.json"))
    accents = parse_accents(_unpacked("kanjium-accents", "accents.txt"))
    words = build_vocab_entries(jmdict, load_jlpt_levels(), accents)
    word_reader = SentenceReader()
    for word in words:
        word["romaji"] = word_reader.read(word["reading"])["romaji"].replace(" ", "")
    kanji_levels = kanji_in_words(words)
    components = read_json(_unpacked("kradfile", "*.json"))["kanji"]
    kanjidic = read_json(_unpacked("kanjidic2", "*.json"))
    kanji = build_kanji_entries(kanjidic, components, kanji_levels)
    strokes = build_stroke_entries(_unpacked("kanjivg", "kanji").parent / "kanji", [k["char"] for k in kanji])
    sentence_bundle = build_sentence_bundle(words, jmdict)
    points, drafts = load_grammar_inputs()
    return {
        "grammar": {"items": build_grammar_entries(sentence_bundle["items"], points, drafts)},
        "mnemonics": {"items": build_mnemonic_entries(kanji)},
        "vocab": {"items": words},
        "kanji": {"items": kanji},
        "strokes": {"items": strokes},
        "sentences": sentence_bundle,
    }


def write_bundles(bundles: dict[str, Any], directory: Path = BUNDLE_DIR) -> dict[str, Any]:
    sources = load_sources()
    manifest: dict[str, Any] = {"schema": BUNDLE_SCHEMA_VERSION, "bundles": {}, "sources": {}}
    for name, payload in sorted(bundles.items()):
        path = directory / f"{name}.json"
        write_json(path, {"schema": BUNDLE_SCHEMA_VERSION, "bundle": name, **payload})
        manifest["bundles"][name] = {
            "file": path.name,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "bytes": path.stat().st_size,
            "count": len(payload["items"]),
        }
    for source_id, source in sorted(sources.items()):
        manifest["sources"][source_id] = {
            "sha256": _local_digest(REPO_ROOT / source.local) if source.local else source.sha256,
            "licence": source.licence,
            "url": source.url,
        }
    write_json(directory / "manifest.json", manifest)
    return manifest


def _local_digest(directory: Path) -> str:
    digest = hashlib.sha256()
    for file in sorted(directory.glob("*.json")):
        digest.update(file.read_bytes())
    return digest.hexdigest()
