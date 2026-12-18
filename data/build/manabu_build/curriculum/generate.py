"""Regenerate data/units/units.json (and per-unit files) from the content bundles."""

from __future__ import annotations

import random
from pathlib import Path
from typing import Any

from ..jsonio import read_json
from ..kanji import is_kanji
from ..paths import BUILD_DIR, DATA_DIR
from .allocation import REVIEW_CATEGORIES, allocate_unit_words, parse_themes
from .exercises import LessonPlan, build_lesson_items
from .lexicon import Lexicon, short_meaning

UNITS_DIR = DATA_DIR / "units"
REVIEW_WORDS = 8
GATE_LESSON_STEP = 2


def _lesson_meta(words: list[dict[str, Any]], level: int, category: str) -> dict[str, Any]:
    glosses = [short_meaning(w) for w in words[:2]]
    kanji = list(dict.fromkeys(c for w in words for c in w["word"] if is_kanji(c)))[:6]
    prefix = "Review: " if category in REVIEW_CATEGORIES else ""
    return {
        "title": prefix + " & ".join(g[:1].upper() + g[1:] for g in glosses),
        "titleJp": "・".join(w["word"] for w in words[:3]),
        "summary": f"{len(words)} JLPT N{level} words practised with real Tatoeba sentences.",
        "vocabKeywords": [w["word"] for w in words],
        "kanjiKeywords": kanji,
    }


def _review_words(unit_words: list[list[dict[str, Any]]], upto: int, lexicon: Lexicon, seed: str) -> list[dict[str, Any]]:
    pool = [w for lesson in unit_words[:upto] for w in lesson]
    rng = random.Random(seed)
    rng.shuffle(pool)
    pool.sort(key=lambda w: not lexicon.links.get(w["id"]))
    return sorted(pool[:REVIEW_WORDS], key=lambda w: int(w["id"]))


def _build_unit(
    unit: dict[str, Any], words_by_lesson: list[list[dict[str, Any]]], level: int, lexicon: Lexicon,
    earlier_words: tuple[dict[str, Any], ...],
) -> list[dict[str, Any]]:
    new_cursor = 0
    lessons: list[dict[str, Any]] = []
    for lesson in unit["lessons"]:
        category = lesson["category"]
        if category in REVIEW_CATEGORIES:
            upto = len(words_by_lesson) if category == "Unit Test" else new_cursor
            words = _review_words(words_by_lesson, upto, lexicon, f"{lesson['id']}:review")
        else:
            words = words_by_lesson[new_cursor]
            new_cursor += 1
        same_unit = [w for lesson_words in words_by_lesson for w in lesson_words if w not in words]
        random.Random(f"{lesson['id']}:support").shuffle(same_unit)
        support = tuple(same_unit) + earlier_words
        plan = LessonPlan(lesson["id"], words, lesson["lessonNumber"] % 2 == 0, support)
        meta = _lesson_meta(words, level, category)
        if category == "Unit Test":
            meta["title"] = f"Unit {unit['unitNumber']} Master Exam: {meta['title']}"
        lessons.append({**{k: lesson[k] for k in _STRUCTURE_KEYS if k in lesson}, **meta, "items": build_lesson_items(lexicon, plan)})
    return lessons


_STRUCTURE_KEYS = ("id", "unitId", "lessonNumber", "dayNumber", "category", "sectionTitle", "iconType")


def _revision_gate(unit: dict[str, Any], lessons: list[dict[str, Any]]) -> dict[str, Any]:
    items: list[dict[str, Any]] = []
    for lesson in lessons[::GATE_LESSON_STEP][:6]:
        for item in lesson["items"][:2]:
            items.append({k: v for k, v in item.items() if k != "explanation"})
    number = unit["unitNumber"]
    return {
        "id": f"gate_unit_{number}", "unitId": unit["id"], "title": f"Unit {number} Mastery Checkpoint",
        "titleJp": f"第{number}週 総復習テスト", "requiredScorePercent": 80, "items": items,
    }


def _summary_points(level: int, words: int, sentences: int, kanji: int) -> list[str]:
    return [
        f"JLPT N{level} の重要語彙{words}語 ({words} words at JLPT N{level})",
        f"実在の例文{sentences}文 ({sentences} real Tatoeba sentences)",
        f"漢字{kanji}字の読みと意味 ({kanji} kanji with readings and meanings)",
        "文脈で学ぶ穴埋め・並べ替え・聞き取り (Cloze, sentence building and dictation)",
        "7日間の段階的カリキュラム (Structured 7-Day Progressive Bundle)",
    ]


def generate_units(units_dir: Path = UNITS_DIR) -> list[dict[str, Any]]:
    lexicon = Lexicon.load()
    themes = parse_themes(read_json(BUILD_DIR / "themes.json"))
    skeleton = read_json(units_dir / "units.json")
    categories = {u["unitNumber"]: [l["category"] for l in u["lessons"]] for u in skeleton}
    allocation = allocate_unit_words(lexicon, themes, categories)
    result: list[dict[str, Any]] = []
    earlier: list[dict[str, Any]] = []
    for unit in skeleton:
        number = unit["unitNumber"]
        level = themes[number].level
        lessons = _build_unit(unit, allocation[number], level, lexicon, tuple(earlier))
        taught = [w for lesson in allocation[number] for w in lesson]
        sentence_ids = {item["audioText"] for lesson in lessons for item in lesson["items"]}
        earlier = sorted(earlier + taught, key=lambda w: (not lexicon.links.get(w['id']), int(w['id'])))[:400]
        kanji = {c for w in taught for c in w["word"] if is_kanji(c)}
        header = {k: v for k, v in unit.items() if k not in ("lessons", "revisionGate", "summaryPoints")}
        result.append({
            **header, "jlptLevel": f"N{level}",
            "summaryPoints": _summary_points(level, len(taught), len(sentence_ids), len(kanji)),
            "lessons": lessons, "revisionGate": _revision_gate(unit, lessons),
        })
    return result
