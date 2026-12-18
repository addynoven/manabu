"""Assign real vocabulary to lessons: thematic fit first, then easiest-first within a unit."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from typing import Any

from .lexicon import Lexicon

WORDS_PER_LESSON = 8
REVIEW_CATEGORIES = {"Review Quiz", "Unit Test"}


@dataclass(frozen=True)
class UnitTheme:
    number: int
    level: int
    keywords: tuple[re.Pattern[str], ...]
    word_pattern: re.Pattern[str] | None
    pinned: tuple[str, ...] = ()


def parse_themes(raw: dict[str, Any]) -> dict[int, UnitTheme]:
    themes: dict[int, UnitTheme] = {}
    for key, spec in raw["units"].items():
        pattern = re.compile(spec["wordPattern"]) if spec.get("wordPattern") else None
        keywords = tuple(re.compile(rf"\b{re.escape(word)}", re.IGNORECASE) for word in spec["keywords"])
        themes[int(key)] = UnitTheme(int(key), spec["level"], keywords, pattern, tuple(spec.get("pinned", ())))
    return themes


def theme_hits(word: dict[str, Any], theme: UnitTheme) -> int:
    text = " ".join(word["meanings"])
    hits = sum(1 for keyword in theme.keywords if keyword.search(text))
    if theme.word_pattern and theme.word_pattern.match(word["word"]):
        hits += 3
    return hits


def fit_score(word: dict[str, Any], theme: UnitTheme, has_examples: bool) -> float:
    return (
        min(theme_hits(word, theme), 3) * 4
        + (2 if word["common"] else 0)
        + (5 if has_examples else 0)
        - len(word["reading"]) * 0.05
    )


def new_word_lesson_count(categories: list[str]) -> int:
    return sum(1 for category in categories if category not in REVIEW_CATEGORIES)


def allocate_unit_words(
    lexicon: Lexicon, themes: dict[int, UnitTheme], lessons_per_unit: dict[int, list[str]]
) -> dict[int, list[list[dict[str, Any]]]]:
    """unit number -> one word list per new-word lesson (review lessons get no new words)."""
    used: set[str] = set()
    used_forms: set[str] = set()  # JMdict can list one written form twice (e.g. 何 as なに and なん)
    allocation: dict[int, list[list[dict[str, Any]]]] = {}
    for level in sorted({t.level for t in themes.values()}, reverse=True):
        level_units = sorted(n for n, t in themes.items() if t.level == level)
        for index, number in enumerate(level_units):
            theme = themes[number]
            lesson_total = new_word_lesson_count(lessons_per_unit[number])
            pool = [w for w in lexicon.by_level[level] if w["id"] not in used and w["word"] not in used_forms]
            units_left = len(level_units) - index
            quota = min(WORDS_PER_LESSON * lesson_total, math.ceil(len(pool) / units_left))
            ranked = sorted(
                pool,
                key=lambda w: (-fit_score(w, theme, bool(lexicon.links.get(w["id"]))), int(w["id"])),
            )
            pinned = pinned_words(lexicon, theme, used, used_forms)
            chosen = pinned + first_unique_forms(ranked, quota - len(pinned), {w["word"] for w in pinned})
            used.update(w["id"] for w in chosen)
            used_forms.update(w["word"] for w in chosen)
            rank_of_pin = {w["id"]: index for index, w in enumerate(pinned)}
            chosen.sort(key=lambda w: (rank_of_pin.get(w["id"], len(pinned)), -min(theme_hits(w, theme), 3), len(w["reading"]), int(w["id"])))
            allocation[number] = split_evenly(chosen, lesson_total)
    return allocation


def pinned_words(lexicon: Lexicon, theme: UnitTheme, used: set[str], used_forms: set[str]) -> list[dict[str, Any]]:
    """Curated must-teach words (e.g. greetings) taken from whichever JLPT level lists them."""
    found: list[dict[str, Any]] = []
    for form in theme.pinned:
        matches = [
            w for level in sorted(lexicon.by_level, reverse=True) for w in lexicon.by_level[level]
            if w["word"] == form and w["id"] not in used and form not in used_forms
        ]
        if matches:
            found.append(matches[0])
    return found


def first_unique_forms(ranked: list[dict[str, Any]], quota: int, taken: set[str]) -> list[dict[str, Any]]:
    chosen: list[dict[str, Any]] = []
    forms: set[str] = set(taken)
    for word in ranked:
        if len(chosen) >= quota:
            break
        if word["word"] not in forms:
            forms.add(word["word"])
            chosen.append(word)
        if len(chosen) == quota:
            break
    return chosen


def split_evenly(words: list[dict[str, Any]], parts: int) -> list[list[dict[str, Any]]]:
    base, extra = divmod(len(words), parts)
    lessons: list[list[dict[str, Any]]] = []
    start = 0
    for index in range(parts):
        size = base + (1 if index < extra else 0)
        lessons.append(words[start : start + size])
        start += size
    return lessons
