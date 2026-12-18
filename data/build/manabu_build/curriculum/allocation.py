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
    fields: frozenset[str] = frozenset()


def parse_themes(raw: dict[str, Any]) -> dict[int, UnitTheme]:
    themes: dict[int, UnitTheme] = {}
    for key, spec in raw["units"].items():
        pattern = re.compile(spec["wordPattern"]) if spec.get("wordPattern") else None
        keywords = tuple(re.compile(rf"\b{re.escape(word)}", re.IGNORECASE) for word in spec["keywords"])
        themes[int(key)] = UnitTheme(int(key), spec["level"], keywords, pattern, tuple(spec.get("pinned", ())), frozenset(spec.get("fields", ())))
    return themes


def theme_hits(word: dict[str, Any], theme: UnitTheme) -> int:
    text = " ".join(word["meanings"])
    hits = sum(1 for keyword in theme.keywords if keyword.search(text))
    if theme.word_pattern and theme.word_pattern.match(word["word"]):
        hits += 3
    hits += 3 * len(theme.fields.intersection(word.get("fields", ())))  # JMdict field tag is stronger than a gloss match
    return hits


def fit_score(word: dict[str, Any], theme: UnitTheme, has_examples: bool) -> float:
    return (
        min(theme_hits(word, theme), 3) * 4
        + (3 if word["common"] else -2)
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
    chosen_by_unit: dict[int, list[dict[str, Any]]] = {}
    lesson_totals = {n: new_word_lesson_count(c) for n, c in lessons_per_unit.items()}
    for number, theme in themes.items():  # curated words first, from whichever level lists them
        pinned = pinned_words(lexicon, theme, used, used_forms)
        used.update(w["id"] for w in pinned)
        used_forms.update(w["word"] for w in pinned)
        chosen_by_unit[number] = pinned
    for level in sorted({t.level for t in themes.values()}, reverse=True):
        level_units = sorted(n for n, t in themes.items() if t.level == level)
        pool = [w for w in lexicon.by_level[level] if w["id"] not in used and w["word"] not in used_forms]
        share = math.ceil((len(pool) + sum(len(chosen_by_unit[n]) for n in level_units)) / len(level_units))
        quotas = {n: min(WORDS_PER_LESSON * lesson_totals[n], share) - len(chosen_by_unit[n]) for n in level_units}
        claimed = claim_themed_words(pool, {n: themes[n] for n in level_units}, lexicon, quotas)
        for number in level_units:
            chosen_by_unit[number] += claimed[number]
            used.update(w["id"] for w in claimed[number])
            used_forms.update(w["word"] for w in claimed[number])
        room = {n: quotas[n] - len(claimed[n]) for n in level_units}
        while any(r > 0 for r in room.values()):  # one lesson's worth per unit per round, so no unit is left with only the words nobody wanted
            for number in level_units:
                leftovers = [w for w in pool if w["id"] not in used and w["word"] not in used_forms]
                ranked = sorted(leftovers, key=lambda w: (-fit_score(w, themes[number], bool(lexicon.links.get(w["id"]))), int(w["id"])))
                filler = first_unique_forms(ranked, min(WORDS_PER_LESSON, room[number]), set(used_forms))
                room[number] = room[number] - len(filler) if filler else 0
                chosen_by_unit[number] += filler
                used.update(w["id"] for w in filler)
                used_forms.update(w["word"] for w in filler)
    allocation: dict[int, list[list[dict[str, Any]]]] = {}
    for number, theme in themes.items():
        pinned_ids = {w["id"]: i for i, w in enumerate(pinned_words_of(chosen_by_unit[number], theme))}
        chosen = sorted(
            chosen_by_unit[number],
            key=lambda w: (pinned_ids.get(w["id"], len(pinned_ids)), -min(theme_hits(w, theme), 3), len(w["reading"]), int(w["id"])),
        )
        allocation[number] = split_evenly(chosen, lesson_totals[number])
    return allocation


def pinned_words_of(words: list[dict[str, Any]], theme: UnitTheme) -> list[dict[str, Any]]:
    order = {form: i for i, form in enumerate(theme.pinned)}
    return sorted((w for w in words if w["word"] in order), key=lambda w: order[w["word"]])


def claim_themed_words(
    pool: list[dict[str, Any]], themes: dict[int, UnitTheme], lexicon: Lexicon, quotas: dict[int, int]
) -> dict[int, list[dict[str, Any]]]:
    """Give each word that fits some unit's theme to the unit it fits best, best fit first, up to quota."""
    candidates: dict[int, list[dict[str, Any]]] = {n: [] for n in themes}
    taken_forms: set[str] = set()
    for word in sorted(pool, key=lambda w: int(w["id"])):
        hits = {n: theme_hits(word, theme) for n, theme in themes.items()}
        best = max(hits, key=lambda n: (hits[n], -n))
        if hits[best] > 0:
            candidates[best].append(word)
    claimed: dict[int, list[dict[str, Any]]] = {}
    for number, words in candidates.items():
        ranked = sorted(words, key=lambda w: (-fit_score(w, themes[number], bool(lexicon.links.get(w["id"]))), int(w["id"])))
        picked = first_unique_forms(ranked, max(quotas[number], 0), taken_forms)
        taken_forms.update(w["word"] for w in picked)
        claimed[number] = picked
    return claimed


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
