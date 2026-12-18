"""Draft grammar explanations and kanji mnemonics with the local model. Output is flagged `draft`."""

from __future__ import annotations

import re
from typing import Any

from ..grammar import GRAMMAR_DIR, load_grammar_inputs
from ..jsonio import read_json, write_json
from ..mnemonics import MNEMONICS_PATH
from ..paths import BUNDLE_DIR
from .omlx import ask

MAX_TEXT_LENGTH = 400
_MARKUP = re.compile(r"[*#`_>]|^\s*[-•]\s*", re.MULTILINE)


def clean_draft(text: str) -> str:
    """Strip markdown and cut at the last whole sentence that fits, so a long draft never ends mid-sentence."""
    flat = " ".join(_MARKUP.sub("", text).split())
    if len(flat) <= MAX_TEXT_LENGTH:
        return flat
    clipped = flat[:MAX_TEXT_LENGTH]
    return clipped[: clipped.rfind(". ") + 1] or clipped


def draft_grammar(limit: int | None = None) -> int:
    points, drafts = load_grammar_inputs()
    todo = [p for p in points if p["id"] not in drafts][:limit]
    for point in todo:
        prompt = (
            f"Japanese grammar point for a JLPT N{point['level']} learner: {point['pattern']} ({point['meaning']}). "
            f"Formation: {point['formation']}. Write two or three plain English sentences explaining when to use it "
            "and one common pitfall. Do not write example sentences. No markdown, no lists."
        )
        drafts[point["id"]] = {"explanation": clean_draft(ask(prompt)), "status": "draft"}
        write_json(GRAMMAR_DIR / "drafts.json", drafts)
        print(f"drafted {point['id']} {point['pattern']}")
    return len(todo)


def draft_mnemonics(levels: tuple[int, ...], limit: int | None = None) -> int:
    kanji = read_json(BUNDLE_DIR / "kanji.json")["items"]
    drafts: dict[str, Any] = read_json(MNEMONICS_PATH) if MNEMONICS_PATH.exists() else {}
    todo = [k for k in kanji if k["jlpt"] in levels and k["char"] not in drafts and k["meanings"]][:limit]
    for entry in todo:
        parts = ", ".join(f"{c['char']} ({c['name']})" for c in entry["components"] if c["name"]) or "none listed"
        prompt = (
            f"Write a vivid one-sentence mnemonic that helps an English speaker remember that the kanji "
            f"{entry['char']} means '{entry['meanings'][0]}'. Its visual components are: {parts}. "
            "Use the components in a tiny story. Under 30 words. No markdown."
        )
        drafts[entry["char"]] = {"text": clean_draft(ask(prompt, max_tokens=120)), "status": "draft"}
        write_json(MNEMONICS_PATH, drafts)
        print(f"drafted {entry['char']}")
    return len(todo)
