"""Read-only view over the committed bundles with deterministic distractor selection."""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from typing import Any

from ..jsonio import read_json
from ..kanji import is_kanji
from ..paths import BUNDLE_DIR

POS_FAMILIES = {
    "v": "verb", "adj-i": "adjective", "adj-na": "adjective", "adj-no": "adjective",
    "adv": "adverb", "adv-to": "adverb", "n": "noun", "n-adv": "noun", "n-t": "noun",
    "exp": "expression", "int": "expression", "prt": "particle", "conj": "conjunction",
    "pn": "pronoun", "ctr": "counter", "pref": "affix", "suf": "affix",
}


def pos_family(word: dict[str, Any]) -> str:
    for tag in word["pos"]:
        if tag.startswith("v"):
            return "verb"
        if tag in POS_FAMILIES:
            return POS_FAMILIES[tag]
    return "other"


def has_kanji(text: str) -> bool:
    return any(is_kanji(char) for char in text)


def short_meaning(word: dict[str, Any]) -> str:
    return word["meanings"][0].split("; ")[0]


MAX_QUESTION_LENGTH = 24


def _is_short_question(text: str) -> bool:
    return text.endswith(("？", "?")) and len(text) <= MAX_QUESTION_LENGTH


@dataclass
class Lexicon:
    words: dict[str, dict[str, Any]]
    sentences: dict[str, dict[str, Any]]
    links: dict[str, list[list[str]]]
    kanji: dict[str, dict[str, Any]]
    by_level: dict[int, list[dict[str, Any]]] = field(default_factory=dict)
    _questions: dict[int, list[dict[str, Any]]] = field(default_factory=dict)

    @classmethod
    def load(cls) -> Lexicon:
        words = {w["id"]: w for w in read_json(BUNDLE_DIR / "vocab.json")["items"]}
        sentence_bundle = read_json(BUNDLE_DIR / "sentences.json")
        lexicon = cls(
            words=words,
            sentences={s["id"]: s for s in sentence_bundle["items"]},
            links=sentence_bundle["links"],
            kanji={k["char"]: k for k in read_json(BUNDLE_DIR / "kanji.json")["items"]},
        )
        for word in words.values():
            lexicon.by_level.setdefault(word["jlpt"], []).append(word)
        for level_words in lexicon.by_level.values():
            level_words.sort(key=lambda w: int(w["id"]))
        return lexicon

    def examples(self, word: dict[str, Any]) -> list[tuple[dict[str, Any], str]]:
        """(sentence, surface form used) pairs for a word, shortest first."""
        return [(self.sentences[sid], surface) for sid, surface in self.links.get(word["id"], [])]

    def questions_for_level(self, level: int) -> list[dict[str, Any]]:
        """Short real question sentences linked to words of one JLPT level, ordered by id."""
        if level not in self._questions:
            ids = {sid for w in self.by_level.get(level, []) for sid, _ in self.links.get(w["id"], [])}
            found = [self.sentences[sid] for sid in ids if _is_short_question(self.sentences[sid]["jp"])]
            self._questions[level] = sorted(found, key=lambda s: int(s["id"]))
        return self._questions[level]

    def meaning_distractors(self, word: dict[str, Any], count: int, seed: str) -> list[str]:
        """English meanings of other words at the same level and part of speech."""
        correct = short_meaning(word).lower()
        return self._sample(word, count, seed, short_meaning, lambda w: short_meaning(w).lower() != correct)

    def surface_distractors(self, word: dict[str, Any], target: str, count: int, seed: str) -> list[str]:
        """Japanese forms resembling the target: same level, family, script and last character."""
        def similar(other: dict[str, Any]) -> bool:
            text = other["word"]
            return (
                text != target
                and has_kanji(text) == has_kanji(target)
                and text[-1] == target[-1]
                and abs(len(text) - len(target)) <= 1
            )

        picked = self._sample(word, count, seed, lambda w: w["word"], similar)
        if len(picked) < count:
            looser = lambda other: other["word"] != target and has_kanji(other["word"]) == has_kanji(target)  # noqa: E731
            more = self._sample(word, count + len(picked), seed + "+", lambda w: w["word"], looser)
            picked += [text for text in more if text not in picked][: count - len(picked)]
        return picked

    def _sample(self, word: dict[str, Any], count: int, seed: str, render: Any, accept: Any) -> list[str]:
        family = pos_family(word)
        pool = [w for w in self.by_level[word["jlpt"]] if w["id"] != word["id"] and accept(w)]
        same_family = [w for w in pool if pos_family(w) == family]
        rng = random.Random(seed)
        rng.shuffle(same_family)
        rng.shuffle(pool)
        chosen: list[str] = []
        for candidate in same_family + pool:
            text = render(candidate)
            if text not in chosen:
                chosen.append(text)
            if len(chosen) == count:
                break
        return chosen
