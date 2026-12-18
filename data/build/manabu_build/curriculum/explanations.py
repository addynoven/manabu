"""Word- and sentence-specific explanations built only from bundle data."""

from __future__ import annotations

import re
from typing import Any

from .lexicon import Lexicon, has_kanji

PITCH_NAMES = {"heiban": "平板 (flat)", "atamadaka": "頭高 (head-high)", "nakadaka": "中高 (mid-high)", "odaka": "尾高 (tail-high)"}
_PAREN = re.compile(r"\s*\([^)]*\)")
LICENCE_LABELS = {"CC0-1.0": "CC0", "CC-BY-2.0-FR": "CC BY 2.0 FR"}


def pitch_label(word: dict[str, Any]) -> str:
    if not word["pitch"]:
        return ""
    first = word["pitch"][0]
    return f"Pitch: {PITCH_NAMES[first['pattern']]} [{first['drop']}]"


def part_of_speech_label(word: dict[str, Any]) -> str:
    names = [_PAREN.sub("", name).strip() for name in word["posNames"][:2]]
    return ", ".join(names)


def kanji_line(lexicon: Lexicon, word: dict[str, Any]) -> str:
    parts: list[str] = []
    for char in dict.fromkeys(word["word"]):
        entry = lexicon.kanji.get(char)
        if entry and has_kanji(char) and entry["meanings"]:
            parts.append(f"{char} {', '.join(entry['meanings'][:2])}")
    return "Kanji: " + " / ".join(parts) if parts else ""


def attribution_line(sentence: dict[str, Any]) -> str:
    return (
        f"Tatoeba #{sentence['id']} by {sentence['author']} "
        f"({LICENCE_LABELS[sentence['licence']]}); translation #{sentence['enId']} by {sentence['enAuthor']}"
    )


def word_explanation(lexicon: Lexicon, word: dict[str, Any], sentence: dict[str, Any] | None) -> str:
    lines = [
        f"{word['word']}（{word['reading']} · {word['romaji']}）: {'; '.join(word['meanings'])}",
        f"JLPT N{word['jlpt']} · {part_of_speech_label(word)}" + (" · common" if word["common"] else ""),
    ]
    lines += [line for line in (pitch_label(word), kanji_line(lexicon, word)) if line]
    if sentence:
        lines += ["", f"Example: {sentence['jp']}", f"{sentence['reading']}", sentence["en"], attribution_line(sentence)]
    return "\n".join(lines)


def sentence_explanation(
    lexicon: Lexicon, sentence: dict[str, Any], word: dict[str, Any] | None, surface: str | None
) -> str:
    lines = [sentence["jp"], sentence["reading"], sentence["romaji"], sentence["en"]]
    if word and surface:
        lines += ["", f"Target word: {surface}（{word['reading']}）: {'; '.join(word['meanings'])}"]
        lines += [line for line in (pitch_label(word), kanji_line(lexicon, word)) if line]
    lines += ["", attribution_line(sentence)]
    return "\n".join(lines)
