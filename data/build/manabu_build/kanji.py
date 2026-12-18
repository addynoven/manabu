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


# Component glyphs that are not kanji in their own right, named after the radical they stand for.
VARIANT_COMPONENT_NAMES = {
    "氵": "water", "艹": "grass", "亻": "person", "扌": "hand", "忄": "heart", "彳": "step", "辶": "road",
    "阝": "mound / town", "刂": "knife", "灬": "fire", "犭": "animal", "礻": "spirit", "衤": "clothes",
    "罒": "net", "⺼": "flesh", "⺾": "grass", "⺌": "small", "⺍": "sprout", "ノ": "slash", "乚": "hook",
    "丶": "dot", "冫": "ice", "宀": "roof", "冖": "cover", "匚": "box", "厂": "cliff", "尸": "body",
    "疒": "illness", "癶": "footsteps", "夂": "go slowly", "龠": "flute", "糸": "thread", "纟": "thread",
    "攵": "tap", "覀": "cover", "⻖": "mound", "⻏": "town", "牜": "cow", "爫": "claw", "耂": "old",
}


def component_names(kanjidic: dict[str, Any]) -> dict[str, str]:
    """Component glyph -> short English name: a kanji's first KANJIDIC meaning, or a curated radical-variant name."""
    names = {c["literal"]: m[0] for c in kanjidic["characters"] if (m := _meanings(c))}
    return {**names, **VARIANT_COMPONENT_NAMES}


def _classical_radical(character: dict[str, Any]) -> int | None:
    for radical in character.get("radicals", []):
        if radical["type"] == "classical":
            return radical["value"]
    return None


def build_kanji_entries(
    kanjidic: dict[str, Any], components: dict[str, list[str]], levels: dict[str, int]
) -> list[dict[str, Any]]:
    names = component_names(kanjidic)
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
                "radical": _classical_radical(character),
                "components": [{"char": c, "name": names.get(c)} for c in components.get(literal, [])],
            }
        )
    return sorted(items, key=lambda item: (-item["jlpt"], item["frequencyRank"] or 9999, item["char"]))
