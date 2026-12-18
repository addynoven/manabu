"""Kanjium pitch-accent parsing and downstep-pattern classification."""

from __future__ import annotations

from pathlib import Path

# Small kana that fuse with the previous kana instead of forming a mora of their own.
_FUSING_SMALL_KANA = set("ゃゅょぁぃぅぇぉャュョァィゥェォ")


def count_morae(reading: str) -> int:
    return sum(1 for char in reading if char not in _FUSING_SMALL_KANA)


def classify_pattern(drop: int, mora_count: int) -> str:
    """Name the pitch pattern from the downstep position (0 = no downstep)."""
    if drop == 0:
        return "heiban"
    if drop == 1:
        return "atamadaka"
    if drop == mora_count:
        return "odaka"
    return "nakadaka"


def parse_accents(path: Path) -> dict[tuple[str, str], list[int]]:
    """Map (written form, reading) to downstep positions from Kanjium's accents.txt."""
    accents: dict[tuple[str, str], list[int]] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        columns = line.split("\t")
        if len(columns) < 3:
            continue
        written, reading, raw_drops = columns[0], columns[1], columns[2]
        drops = [int(part) for part in raw_drops.split(",") if part.strip().isdigit()]
        if drops:
            accents[(written, reading)] = drops
    return accents


def lookup_pitch(
    accents: dict[tuple[str, str], list[int]], written: str, reading: str
) -> list[dict[str, int | str]]:
    drops = accents.get((written, reading)) or accents.get((reading, reading)) or []
    morae = count_morae(reading)
    return [{"drop": drop, "pattern": classify_pattern(drop, morae)} for drop in drops if drop <= morae]
