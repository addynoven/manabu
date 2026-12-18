"""Sentence bundle: Tatoeba sentences with a per-sentence licence filter, linked to vocab."""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Any

LICENCE_CC0 = "CC0-1.0"
LICENCE_BY = "CC-BY-2.0-FR"
MIN_JAPANESE_CHARS = 5
MAX_JAPANESE_CHARS = 32
MAX_ENGLISH_CHARS = 110
_SENTENCE_END = ("。", "？", "！", "?", "!", "．")
_UNWANTED = re.compile(r"[A-Za-z0-9０-９Ａ-Ｚａ-ｚ（）()\[\]「」『』\"]")
_NO_AUTHOR = {"", "\\N"}


def read_tsv(path: Path) -> Iterable[list[str]]:
    with path.open(encoding="utf-8") as handle:
        for line in handle:
            yield line.rstrip("\n").split("\t")


def load_cc0_ids(path: Path) -> set[str]:
    return {row[0] for row in read_tsv(path) if row}


def load_authored(path: Path, wanted: set[str] | None = None) -> dict[str, tuple[str, str]]:
    """sentence id -> (text, author). Sentences without a named author are dropped:
    CC BY needs attribution, so an unattributed sentence cannot be shipped."""
    sentences: dict[str, tuple[str, str]] = {}
    for row in read_tsv(path):
        if len(row) < 4 or row[3] in _NO_AUTHOR:
            continue
        if wanted is None or row[0] in wanted:
            sentences[row[0]] = (row[2], row[3])
    return sentences


def load_links(path: Path) -> dict[str, list[str]]:
    links: dict[str, list[str]] = {}
    for row in read_tsv(path):
        if len(row) >= 2:
            links.setdefault(row[0], []).append(row[1])
    return links


def licence_for(sentence_id: str, cc0_ids: set[str]) -> str:
    return LICENCE_CC0 if sentence_id in cc0_ids else LICENCE_BY


def is_teachable_japanese(text: str) -> bool:
    if not MIN_JAPANESE_CHARS <= len(text) <= MAX_JAPANESE_CHARS:
        return False
    if not text.endswith(_SENTENCE_END) or _UNWANTED.search(text):
        return False
    return True


def is_teachable_english(text: str) -> bool:
    return 0 < len(text) <= MAX_ENGLISH_CHARS


def pick_translation(
    japanese_id: str,
    links: dict[str, list[str]],
    english: dict[str, tuple[str, str]],
) -> tuple[str, str, str] | None:
    """First authored, short English translation: (english id, text, author)."""
    for english_id in links.get(japanese_id, []):
        found = english.get(english_id)
        if found and is_teachable_english(found[0]):
            return english_id, found[0], found[1]
    return None


def example_links_from_jmdict(
    jmdict: dict[str, Any], vocab_ids: set[str]
) -> dict[str, list[tuple[str, str]]]:
    """vocab id -> [(Tatoeba Japanese sentence id, surface form used in that sentence)]."""
    links: dict[str, list[tuple[str, str]]] = {}
    for entry in jmdict["words"]:
        if entry["id"] not in vocab_ids:
            continue
        seen: set[str] = set()
        for sense in entry["sense"]:
            for example in sense.get("examples", []):
                sentence_id = example["source"]["value"]
                if example["source"]["type"] == "tatoeba" and sentence_id not in seen:
                    seen.add(sentence_id)
                    links.setdefault(entry["id"], []).append((sentence_id, example["text"]))
    return links


def scan_for_word(
    word: str, sentences: dict[str, str], accept: Callable[[str], bool]
) -> list[str]:
    """Ids of sentences that contain a kanji-bearing word; used when JMdict has no example."""
    return [sid for sid, text in sentences.items() if word in text and accept(text)]
