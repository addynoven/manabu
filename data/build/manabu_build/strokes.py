"""Stroke-order bundle parsed from KanjiVG SVG files (shipped locally, no CDN)."""

from __future__ import annotations

import re
from pathlib import Path

_PATH_TAG = re.compile(r'<path\b[^>]*?\bid="kvg:[0-9a-f]+-s(\d+)"[^>]*?\bd="([^"]+)"', re.IGNORECASE)
_PATH_TAG_REVERSED = re.compile(r'<path\b[^>]*?\bd="([^"]+)"[^>]*?\bid="kvg:[0-9a-f]+-s(\d+)"', re.IGNORECASE)


def parse_stroke_paths(svg_text: str) -> list[str]:
    """Return stroke path data in drawing order."""
    numbered = {int(n): d for n, d in _PATH_TAG.findall(svg_text)}
    for d, n in _PATH_TAG_REVERSED.findall(svg_text):
        numbered.setdefault(int(n), d)
    return [numbered[n] for n in sorted(numbered)]


def build_stroke_entries(svg_dir: Path, characters: list[str]) -> list[dict[str, object]]:
    items: list[dict[str, object]] = []
    for char in characters:
        svg_file = svg_dir / f"{ord(char):05x}.svg"
        if not svg_file.exists():
            continue
        paths = parse_stroke_paths(svg_file.read_text(encoding="utf-8"))
        if paths:
            items.append({"char": char, "strokes": paths})
    return items
