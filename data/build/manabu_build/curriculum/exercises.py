"""The eight exercise types of a lesson, each built from real words and Tatoeba sentences."""

from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Any

from .explanations import attribution_line, sentence_explanation, word_explanation
from .lexicon import Lexicon, has_kanji, pos_family, short_meaning

HIRAGANA = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"
KATAKANA = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"
MIN_CHUNKS, MAX_CHUNKS = 3, 7
MATCH_PAIR_COUNT = 5
MIN_OWN_SENTENCES = 6


class LessonContentError(Exception):
    """Raised when a lesson cannot be filled with real, valid exercises."""


@dataclass(frozen=True)
class Example:
    sentence: dict[str, Any]
    surface: str
    word: dict[str, Any]


@dataclass(frozen=True)
class LessonPlan:
    lesson_id: str
    words: list[dict[str, Any]]
    reverse_listen: bool
    support_words: tuple[dict[str, Any], ...] = ()


def _item(lesson_id: str, number: int, kind: str, **fields: Any) -> dict[str, Any]:
    return {"id": f"{lesson_id}_{number}", "type": kind, **fields}


def _word_fields(word: dict[str, Any]) -> dict[str, Any]:
    return {
        "furigana": word["reading"],
        "romaji": word["romaji"],
        "audioText": word["reading"] if word["word"] == word["reading"] else word["word"],
    }


def _sentence_fields(sentence: dict[str, Any]) -> dict[str, Any]:
    return {"furigana": sentence["reading"], "romaji": sentence["romaji"], "audioText": sentence["jp"]}


def closest_support(words: list[dict[str, Any]], candidates: list[dict[str, Any]], lexicon: Lexicon) -> list[dict[str, Any]]:
    """Order sentence donors by closeness to the lesson: shared kanji, same part of speech, then id (deterministic)."""
    taught_kanji = {c for w in words for c in w["word"] if has_kanji(c)}
    families = {pos_family(w) for w in words}

    def closeness(candidate: dict[str, Any]) -> tuple[int, int, int]:
        shared = len(taught_kanji.intersection(candidate["word"]))
        return (-shared, 0 if pos_family(candidate) in families else 1, int(candidate["id"]))

    return sorted((c for c in candidates if lexicon.links.get(c["id"])), key=closeness)


def collect_examples(lexicon: Lexicon, plan: LessonPlan) -> list[Example]:
    rng = random.Random(f"{plan.lesson_id}:examples")
    own = [Example(s, surface, w) for w in plan.words for s, surface in lexicon.examples(w)]
    rng.shuffle(own)
    if len({e.sentence["id"] for e in own}) >= MIN_OWN_SENTENCES:
        return own
    # Words such as greetings rarely appear as a headword in a sentence; borrow real sentences
    # from other words taught in the same unit rather than inventing any. Callers order support words by closeness.
    support = [Example(s, surface, w) for w in plan.support_words for s, surface in lexicon.examples(w)]
    return own + support


def _take(examples: list[Example], used: set[str], accept: Any) -> Example:
    for example in examples:
        if example.sentence["id"] not in used and accept(example):
            used.add(example.sentence["id"])
            return example
    raise LessonContentError("not enough distinct real sentences for this lesson")


def _take_cloze(examples: list[Example], used: set[str], plan: LessonPlan) -> Example:
    """Prefer a blank on a word this lesson teaches and that is longer than one character."""
    taught = {w["id"] for w in plan.words}
    try:
        return _take(examples, used, lambda e: e.word["id"] in taught and len(e.surface) >= 2)
    except LessonContentError:
        return _take(examples, used, lambda e: True)


def _chunkable(example: Example) -> bool:
    return MIN_CHUNKS <= len(example.sentence["chunks"]) <= MAX_CHUNKS


def _first_example(lexicon: Lexicon, word: dict[str, Any]) -> dict[str, Any] | None:
    examples = lexicon.examples(word)
    return examples[0][0] if examples else None


def listen_item(lexicon: Lexicon, plan: LessonPlan) -> dict[str, Any]:
    word = plan.words[0]
    meaning = short_meaning(word)
    seed = f"{plan.lesson_id}:listen"
    if plan.reverse_listen:
        options = [word["word"], *lexicon.surface_distractors(word, word["word"], 3, seed)]
        answer = word["word"]
        english = meaning
    else:
        options = [meaning, *lexicon.meaning_distractors(word, 3, seed)]
        answer = meaning
        english = meaning
    random.Random(seed).shuffle(options)
    return _item(
        plan.lesson_id, 1, "listen", prompt=word["word"], english=english, options=options,
        correctAnswer=answer, explanation=word_explanation(lexicon, word, _first_example(lexicon, word)), **_word_fields(word),
    )


def spell_item(lexicon: Lexicon, plan: LessonPlan) -> dict[str, Any]:
    word = plan.words[1]
    reading = word["reading"]
    alphabet = KATAKANA if reading[0] in KATAKANA or reading[0] == "ー" else HIRAGANA
    rng = random.Random(f"{plan.lesson_id}:spell")
    extras = rng.sample([c for c in alphabet if c not in reading], 3)
    tiles = list(reading) + extras
    rng.shuffle(tiles)
    return _item(
        plan.lesson_id, 2, "spell", prompt=word["word"],
        english=f"Spell the reading of {word['word']}: {short_meaning(word)}",
        tileBank=tiles, correctAnswer=reading, explanation=word_explanation(lexicon, word, _first_example(lexicon, word)),
        **_word_fields(word),
    )


def cloze_item(lexicon: Lexicon, plan: LessonPlan, example: Example) -> dict[str, Any]:
    sentence, word, target = example.sentence, example.word, example.surface
    blanked = sentence["jp"].replace(target, "{{BLANK}}", 1)
    options = [target, *lexicon.surface_distractors(word, target, 3, f"{plan.lesson_id}:cloze")]
    random.Random(f"{plan.lesson_id}:cloze-order").shuffle(options)
    return _item(
        plan.lesson_id, 3, "cloze", prompt=sentence["jp"], english=sentence["en"], clozeSentence=blanked,
        clozeTarget=target, clozeOptions=options, options=options, correctAnswer=target,
        explanation=sentence_explanation(lexicon, sentence, word, target), **_sentence_fields(sentence),
    )


def _distractor_chunk(lexicon: Lexicon, example: Example, seed: str) -> str:
    rng = random.Random(seed)
    own = set(example.sentence["chunks"])
    pool = [c for s in rng.sample(list(lexicon.sentences.values()), 40) for c in s["chunks"] if c not in own]
    return rng.choice([c for c in pool if 1 < len(c) <= 6] or pool)


def arrangement_item(lexicon: Lexicon, plan: LessonPlan, example: Example, number: int) -> dict[str, Any]:
    """Shared builder for scramble (tile order) and dictate (listen then order)."""
    sentence = example.sentence
    kind, token_key, solution_key = (
        ("scramble", "scrambleTokens", "scrambleSolution") if number == 4 else ("dictate", "dictateTokens", "dictateSolution")
    )
    tokens = [*sentence["chunks"], _distractor_chunk(lexicon, example, f"{plan.lesson_id}:{kind}")]
    random.Random(f"{plan.lesson_id}:{kind}-order").shuffle(tokens)
    return _item(
        plan.lesson_id, number, kind, prompt=sentence["jp"], english=sentence["en"],
        correctAnswer=sentence["jp"], explanation=sentence_explanation(lexicon, sentence, example.word, example.surface),
        **{token_key: tokens, solution_key: sentence["chunks"]}, **_sentence_fields(sentence),
    )


def speak_item(lexicon: Lexicon, plan: LessonPlan) -> dict[str, Any]:
    word = plan.words[2 % len(plan.words)]
    return _item(
        plan.lesson_id, 5, "speak", prompt=word["word"], english=short_meaning(word),
        targetSpeech=word["word"], correctAnswer=word["word"],
        explanation=word_explanation(lexicon, word, _first_example(lexicon, word)), **_word_fields(word),
    )


def match_item(lexicon: Lexicon, plan: LessonPlan) -> dict[str, Any]:
    chosen = plan.words[:MATCH_PAIR_COUNT]
    pairs = [
        {"id": f"p_{index}", "left": w["word"], "right": short_meaning(w), "furigana": w["reading"], "romaji": w["romaji"]}
        for index, w in enumerate(chosen)
    ]
    return _item(
        plan.lesson_id, 7, "match", prompt="・".join(w["word"] for w in chosen),
        english="Match each Japanese word to its English meaning.", matchPairs=pairs,
        furigana="・".join(w["reading"] for w in chosen), romaji=", ".join(w["romaji"] for w in chosen),
        audioText=chosen[0]["reading"], correctAnswer=pairs[0]["right"],
        explanation="\n".join(word_explanation(lexicon, w, None).split("\n")[0] for w in chosen),
    )


def partner_line(lexicon: Lexicon, plan: LessonPlan, answer: dict[str, Any]) -> dict[str, Any]:
    """A real question sentence for the conversation partner: one using this lesson's words if any, else same level."""
    own_ids = {s["id"] for w in plan.words for s, _ in lexicon.examples(w)}
    questions = [q for q in lexicon.questions_for_level(plan.words[0]["jlpt"]) if q["id"] != answer["id"]]
    pool = [q for q in questions if q["id"] in own_ids] or questions
    if not pool:
        raise LessonContentError(f"{plan.lesson_id}: no real question sentence for the dialogue partner")
    line = random.Random(f"{plan.lesson_id}:partner").choice(pool)
    return {"id": line["id"], "jp": line["jp"], "reading": line["reading"], "romaji": line["romaji"], "en": line["en"]}


def dialogue_item(lexicon: Lexicon, plan: LessonPlan, example: Example) -> dict[str, Any]:
    sentence = example.sentence
    rng = random.Random(f"{plan.lesson_id}:dialogue")
    same_level = [s for s in lexicon.sentences.values() if s["id"] != sentence["id"]]
    close = sorted(rng.sample(same_level, 60), key=lambda s: abs(len(s["jp"]) - len(sentence["jp"])))[:3]
    options = [sentence["jp"], *(s["jp"] for s in close)]
    rng.shuffle(options)
    partner = partner_line(lexicon, plan, sentence)
    partner_credit = attribution_line(lexicon.sentences[partner["id"]])
    return _item(
        plan.lesson_id, 8, "dialogue", prompt=sentence["en"], dialogueSpeaker="Tatoeba",
        dialoguePrompt=sentence["en"], dialoguePartner=partner, english=f"Which sentence means “{sentence['en']}”",
        dialogueOptions=options, options=options, correctAnswer=sentence["jp"],
        explanation=sentence_explanation(lexicon, sentence, example.word, example.surface) + f"\nPartner line: {partner_credit}",
        **_sentence_fields(sentence),
    )


def build_lesson_items(lexicon: Lexicon, plan: LessonPlan) -> list[dict[str, Any]]:
    if len(plan.words) < MATCH_PAIR_COUNT:
        raise LessonContentError(f"{plan.lesson_id}: needs at least {MATCH_PAIR_COUNT} words")
    examples = collect_examples(lexicon, plan)
    used: set[str] = set()
    cloze = _take_cloze(examples, used, plan)
    scramble = _take(examples, used, _chunkable)
    dictate = _take(examples, used, _chunkable)
    dialogue = _take(examples, used, lambda e: True)
    return [
        listen_item(lexicon, plan),
        spell_item(lexicon, plan),
        cloze_item(lexicon, plan, cloze),
        arrangement_item(lexicon, plan, scramble, 4),
        speak_item(lexicon, plan),
        arrangement_item(lexicon, plan, dictate, 6),
        match_item(lexicon, plan),
        dialogue_item(lexicon, plan, dialogue),
    ]
