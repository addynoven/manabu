"""Kanji bundle from KANJIDIC2 and KRADFILE, restricted to kanji used in vocabulary."""

from __future__ import annotations

from typing import Any

_CJK_START, _CJK_END = "一", "鿿"


def is_kanji(char: str) -> bool:
    return _CJK_START <= char <= _CJK_END or char == "々"


def kanji_in_words(words: list[dict[str, Any]]) -> dict[str, int]:
    """Kanji appearing in vocab -> easiest JLPT level of any word using it."""
    levels: dict[str, int] = {}
    for word in words:
        for char in word["word"]:
            if is_kanji(char):
                levels[char] = max(levels.get(char, 0), word["jlpt"])
    return levels


def _readings(character: dict[str, Any], kind: str) -> list[str]:
    groups = character.get("readingMeaning", {}).get("groups", [])
    return [r["value"] for g in groups for r in g.get("readings", []) if r["type"] == kind]


def _meanings(character: dict[str, Any]) -> list[str]:
    groups = character.get("readingMeaning", {}).get("groups", [])
    return [m["value"] for g in groups for m in g.get("meanings", []) if m["lang"] == "en"][:5]


def build_kanji_entries(
    kanjidic: dict[str, Any], components: dict[str, list[str]], levels: dict[str, int]
) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for character in kanjidic["characters"]:
        literal = character["literal"]
        if literal not in levels:
            continue
        misc = character["misc"]
        items.append(
            {
                "char": literal,
                "jlpt": levels[literal],
                "grade": misc.get("grade"),
                "strokeCount": (misc.get("strokeCounts") or [None])[0],
                "frequencyRank": misc.get("frequency"),
                "meanings": _meanings(character),
                "onyomi": _readings(character, "ja_on"),
                "kunyomi": _readings(character, "ja_kun"),
                "radicals": components.get(literal, []),
            }
        )
    return sorted(items, key=lambda item: (-item["jlpt"], item["frequencyRank"] or 9999, item["char"]))
