"""Grammar bundle: curated N5-N3 points matched to real Tatoeba sentences, with rule-built exercises."""

from __future__ import annotations

import random
import re
from typing import Any

from .jsonio import read_json
from .paths import DATA_DIR

GRAMMAR_DIR = DATA_DIR / "grammar"
EXAMPLES_PER_POINT = 4
MIN_EXAMPLES = 3
MIN_SENTENCE_LENGTH, MAX_SENTENCE_LENGTH = 6, 32
MIN_CHUNKS, MAX_CHUNKS = 3, 7


class GrammarError(Exception):
    """Raised when a curated point cannot be backed by enough real sentences."""


def _candidates(point: dict[str, Any], sentences: list[dict[str, Any]]) -> list[tuple[dict[str, Any], str]]:
    pattern = re.compile(point["regex"])
    found: list[tuple[dict[str, Any], str]] = []
    for sentence in sentences:
        if not MIN_SENTENCE_LENGTH <= len(sentence["jp"]) <= MAX_SENTENCE_LENGTH:
            continue
        match = pattern.search(sentence["jp"])
        if match:
            found.append((sentence, match.group(0)))
    return sorted(found, key=lambda pair: (len(pair[0]["jp"]), int(pair[0]["id"])))


def select_grammar_sentence_ids(points: list[dict[str, Any]], pool: dict[str, str], per_point: int) -> set[str]:
    """Sentence ids for the grammar bundle, chosen straight from the full Tatoeba pool (jp text by id)."""
    selected: set[str] = set()
    ordered = sorted(pool.items(), key=lambda pair: (len(pair[1]), int(pair[0])))
    for point in points:
        pattern = re.compile(point["regex"])
        hits = [
            (sid, match.group(0)) for sid, text in ordered
            if MIN_SENTENCE_LENGTH <= len(text) <= MAX_SENTENCE_LENGTH and (match := pattern.search(text))
        ]
        spans: set[str] = set()
        picked: list[str] = []
        for sid, span in hits:  # one sentence per distinct surface span first, then the shortest remaining
            if span not in spans:
                spans.add(span)
                picked.append(sid)
        picked += [sid for sid, _ in hits if sid not in picked]
        selected.update(picked[:per_point + 2])
    return selected


def _example(sentence: dict[str, Any], span: str) -> dict[str, Any]:
    return {
        "sentenceId": sentence["id"], "jp": sentence["jp"], "reading": sentence["reading"], "romaji": sentence["romaji"],
        "en": sentence["en"], "span": span, "chunks": sentence["chunks"],
        "author": sentence["author"], "enAuthor": sentence["enAuthor"], "enId": sentence["enId"],
        "licence": sentence["licence"],
    }


def _spread(candidates: list[tuple[dict[str, Any], str]], count: int) -> list[tuple[dict[str, Any], str]]:
    """Short sentences first, but different surface spans where possible so examples show variety."""
    chosen: list[tuple[dict[str, Any], str]] = []
    seen_spans: set[str] = set()
    for pair in candidates:
        if pair[1] not in seen_spans:
            chosen.append(pair)
            seen_spans.add(pair[1])
        if len(chosen) == count:
            return chosen
    for pair in candidates:
        if pair not in chosen:
            chosen.append(pair)
        if len(chosen) == count:
            break
    return chosen


def _exercises(point: dict[str, Any], examples: list[dict[str, Any]], pool: list[str]) -> list[dict[str, Any]]:
    rng = random.Random(point["id"])
    first = examples[0]
    wrong = [span for span in dict.fromkeys(pool) if span != first["span"] and span not in first["jp"]]
    options = [first["span"], *rng.sample(wrong, 3)]
    rng.shuffle(options)
    cloze = {
        "id": f"{point['id']}_cloze", "type": "cloze", "prompt": first["jp"], "english": first["en"],
        "clozeSentence": first["jp"].replace(first["span"], "{{BLANK}}", 1), "clozeTarget": first["span"],
        "options": options, "correctAnswer": first["span"],
    }
    arrangeable = [e for e in examples[1:] if MIN_CHUNKS <= len(e["chunks"]) <= MAX_CHUNKS] or examples[1:]
    second = arrangeable[0]
    tokens = list(second["chunks"])
    rng.shuffle(tokens)
    scramble = {
        "id": f"{point['id']}_scramble", "type": "scramble", "prompt": second["jp"], "english": second["en"],
        "scrambleTokens": tokens, "scrambleSolution": second["chunks"], "correctAnswer": second["jp"],
    }
    return [cloze, scramble]


def build_grammar_entries(sentences: list[dict[str, Any]], points: list[dict[str, Any]], drafts: dict[str, Any]) -> list[dict[str, Any]]:
    matched = {p["id"]: _spread(_candidates(p, sentences), EXAMPLES_PER_POINT) for p in points}
    spans_by_level: dict[int, list[str]] = {}
    for point in points:
        spans_by_level.setdefault(point["level"], []).extend(span for _, span in matched[point["id"]][:1])
    entries: list[dict[str, Any]] = []
    for point in points:
        found = matched[point["id"]]
        if len(found) < MIN_EXAMPLES:
            raise GrammarError(f"{point['id']} {point['pattern']}: only {len(found)} real sentences match")
        examples = [_example(sentence, span) for sentence, span in found]
        draft = drafts.get(point["id"])
        entries.append(
            {
                "id": point["id"], "level": point["level"], "pattern": point["pattern"], "meaning": point["meaning"],
                "formation": point["formation"],
                "explanation": draft["explanation"] if draft else None,
                "explanationStatus": draft["status"] if draft else "missing",
                "examples": examples,
                "exercises": _exercises(point, examples, spans_by_level[point["level"]]),
            }
        )
    return sorted(entries, key=lambda e: (-e["level"], e["id"]))


def load_grammar_inputs() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    points = read_json(GRAMMAR_DIR / "points.json")["points"]
    drafts_path = GRAMMAR_DIR / "drafts.json"
    return points, read_json(drafts_path) if drafts_path.exists() else {}
