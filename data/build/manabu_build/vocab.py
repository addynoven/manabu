"""Vocabulary bundle: Waller JLPT lists joined to JMdict entries and Kanjium pitch."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from .jsonio import read_json
from .paths import DATA_DIR
from .pitch import lookup_pitch

JLPT_LEVELS = (5, 4, 3, 2, 1)  # easiest first
_PARENTHETICAL = re.compile(r"\s*\([^)]*\)")


def load_jlpt_levels(vocab_dir: Path = DATA_DIR / "vocab") -> dict[str, dict[str, str | int]]:
    """JMdict id -> {level, kanji, kana}; when listed twice the easier level wins."""
    levels: dict[str, dict[str, str | int]] = {}
    for level in JLPT_LEVELS:
        for row in read_json(vocab_dir / f"vocab_n{level}.json"):
            if not row["jmdict_seq"]:
                continue  # Waller rows without a JMdict link cannot be matched to a dictionary entry
            levels.setdefault(
                row["jmdict_seq"], {"level": level, "kanji": row["kanji"], "kana": row["kana"]}
            )
    return levels


def clean_gloss(text: str) -> str:
    """Drop parenthetical usage notes so options stay short and comparable."""
    cleaned = _PARENTHETICAL.sub("", text).strip(" ,;")
    return cleaned or text.strip()


def summarise_senses(senses: list[dict[str, Any]], limit: int = 3) -> list[str]:
    summaries: list[str] = []
    for sense in senses:
        glosses = [clean_gloss(g["text"]) for g in sense["gloss"] if g.get("text")]
        if not glosses:
            continue
        summary = "; ".join(glosses[:2])
        if summary not in summaries:
            summaries.append(summary)
        if len(summaries) == limit:
            break
    return summaries


def collect_pos(senses: list[dict[str, Any]], tag_names: dict[str, str]) -> list[str]:
    ordered: list[str] = []
    for sense in senses:
        for tag in sense["partOfSpeech"]:
            if tag not in ordered:
                ordered.append(tag)
    return [f"{tag}|{tag_names.get(tag, tag)}" for tag in ordered]


def collect_fields(senses: list[dict[str, Any]]) -> list[str]:
    """JMdict field-of-application tags (law, comp, med, ...) in first-seen order."""
    ordered: list[str] = []
    for sense in senses:
        for tag in sense.get("field", []):
            if tag not in ordered:
                ordered.append(tag)
    return ordered


def build_vocab_entries(
    jmdict: dict[str, Any],
    levels: dict[str, dict[str, str | int]],
    accents: dict[tuple[str, str], list[int]],
) -> list[dict[str, Any]]:
    entries_by_id = {word["id"]: word for word in jmdict["words"] if word["id"] in levels}
    items: list[dict[str, Any]] = []
    for seq in sorted(levels, key=int):
        entry = entries_by_id.get(seq)
        if entry is None:
            continue
        listed = levels[seq]
        written = str(listed["kanji"]) or str(listed["kana"])
        reading = str(listed["kana"])
        meanings = summarise_senses(entry["sense"])
        if not meanings:
            continue
        pos = collect_pos(entry["sense"], jmdict["tags"])
        items.append(
            {
                "id": seq,
                "word": written,
                "reading": reading,
                "jlpt": listed["level"],
                "common": any(form["common"] for form in entry["kana"] + entry["kanji"]),
                "pos": [tag.split("|")[0] for tag in pos],
                "posNames": [tag.split("|")[1] for tag in pos],
                "meanings": meanings,
                "fields": collect_fields(entry["sense"]),
                "pitch": lookup_pitch(accents, written, reading),
            }
        )
    return items
