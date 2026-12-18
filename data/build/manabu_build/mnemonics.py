"""Kanji mnemonic bundle: committed drafts (written by the local model, flagged until a human reviews them)."""

from __future__ import annotations

from typing import Any

from .jsonio import read_json
from .paths import DATA_DIR

MNEMONICS_PATH = DATA_DIR / "kanji" / "mnemonics.json"
STATUSES = ("draft", "reviewed")


def build_mnemonic_entries(kanji: list[dict[str, Any]]) -> list[dict[str, Any]]:
    drafts: dict[str, dict[str, str]] = read_json(MNEMONICS_PATH) if MNEMONICS_PATH.exists() else {}
    known = {entry["char"]: entry for entry in kanji}
    items: list[dict[str, Any]] = []
    for char in sorted(drafts, key=lambda c: (-known[c]["jlpt"], c) if c in known else (0, c)):
        if char not in known:
            continue
        items.append({"char": char, "mnemonic": drafts[char]["text"], "status": drafts[char]["status"]})
    return items
