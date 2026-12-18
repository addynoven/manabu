"""Readings, romaji and learner-sized chunks for sentences (pykakasi, build time only)."""

from __future__ import annotations

from typing import Any

_ATTACHING_PARTICLES = {
    "は", "が", "を", "に", "で", "と", "も", "へ", "の", "や", "か", "ね", "よ", "から", "まで", "より", "って",
}
_PUNCTUATION = set("。、？！?!．，")
# Hepburn spells these particles by pronunciation, not by kana.
_PARTICLE_ROMAJI = {"は": "wa", "へ": "e", "を": "o"}


def _converter() -> Any:
    import pykakasi  # build-time dependency only (data/build/requirements.txt)

    return pykakasi.kakasi()


def chunk_tokens(tokens: list[str]) -> list[str]:
    """Merge raw morphological tokens into bunsetsu-like chunks.

    Particles and punctuation attach to the token before them, so 冷たい|ホットコーヒーを|飲みます。
    """
    chunks: list[str] = []
    for token in tokens:
        if chunks and (token in _ATTACHING_PARTICLES or token in _PUNCTUATION):
            chunks[-1] += token
        else:
            chunks.append(token)
    return chunks


class SentenceReader:
    def __init__(self) -> None:
        self._kakasi = _converter()

    def read(self, text: str) -> dict[str, Any]:
        parts = self._kakasi.convert(text)
        tokens = [part["orig"] for part in parts]
        if "".join(tokens) != text:
            raise ValueError(f"tokenisation lost characters: {text!r}")
        return {
            "reading": "".join(part["hira"] for part in parts),
            "romaji": " ".join(
                _PARTICLE_ROMAJI.get(part["orig"], part["hepburn"]) for part in parts if part["hepburn"]
            ),
            "chunks": chunk_tokens(tokens),
        }
