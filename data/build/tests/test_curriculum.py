"""Acceptance tests for the generated 30-unit curriculum (data/units/units.json)."""

import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from manabu_build.paths import BUNDLE_DIR, DATA_DIR, REPO_ROOT

BANNED = re.compile(
    r"antonym|different meaning|incorrect pronunciation|similar meaning|distractor|placeholder|"
    r"understanding when to use|essential for natural communication|cultural & social etiquette",
    re.IGNORECASE,
)
JAPANESE = re.compile(r"[぀-ヿ一-龯]")
EXPECTED_TYPES = ["listen", "spell", "cloze", "scramble", "speak", "dictate", "match", "dialogue"]
REVIEW = {"Review Quiz", "Unit Test"}


def lessons_of(units: list[dict]) -> list[tuple[dict, dict]]:
    return [(unit, lesson) for unit in units for lesson in unit["lessons"]]


class CurriculumTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.units = json.loads((DATA_DIR / "units" / "units.json").read_text(encoding="utf-8"))
        sentences = json.loads((BUNDLE_DIR / "sentences.json").read_text(encoding="utf-8"))["items"]
        cls.sentence_texts = {s["jp"] for s in sentences}
        cls.vocab = {w["word"] for w in json.loads((BUNDLE_DIR / "vocab.json").read_text(encoding="utf-8"))["items"]}

    def test_shape_is_thirty_units_of_fifteen_lessons(self) -> None:
        self.assertEqual(len(self.units), 30)
        self.assertTrue(all(len(u["lessons"]) == 15 for u in self.units))

    def test_at_least_two_thousand_unique_real_words(self) -> None:
        words = {w for _, lesson in lessons_of(self.units) for w in lesson["vocabKeywords"]}
        self.assertGreaterEqual(len(words), 2000)
        self.assertTrue(words <= self.vocab, "every word must exist in the vocab bundle")

    def test_new_words_are_never_taught_twice(self) -> None:
        seen: set[str] = set()
        for _, lesson in lessons_of(self.units):
            if lesson["category"] in REVIEW:
                continue
            fresh = set(lesson["vocabKeywords"])
            self.assertFalse(fresh & seen, lesson["id"])
            seen |= fresh

    def test_review_lessons_reuse_only_unit_words(self) -> None:
        for unit in self.units:
            taught: set[str] = set()
            for lesson in unit["lessons"]:
                if lesson["category"] not in REVIEW:
                    taught |= set(lesson["vocabKeywords"])
                else:
                    self.assertTrue(set(lesson["vocabKeywords"]) <= taught, lesson["id"])

    def test_every_lesson_has_eight_exercises_in_order(self) -> None:
        for _, lesson in lessons_of(self.units):
            self.assertEqual([i["type"] for i in lesson["items"]], EXPECTED_TYPES, lesson["id"])

    def test_every_lesson_has_real_tatoeba_sentences(self) -> None:
        for _, lesson in lessons_of(self.units):
            sentences = [i["correctAnswer"] for i in lesson["items"] if i["type"] in ("scramble", "dictate", "dialogue")]
            sentences.append(next(i["prompt"] for i in lesson["items"] if i["type"] == "cloze"))
            self.assertEqual(len(set(sentences)), 4, lesson["id"])
            for sentence in sentences:
                self.assertIn(sentence, self.sentence_texts, f"{lesson['id']}: not a bundled sentence")

    def test_no_template_text_and_explanations_are_specific(self) -> None:
        for _, lesson in lessons_of(self.units):
            for item in lesson["items"]:
                blob = json.dumps(item, ensure_ascii=False)
                self.assertIsNone(BANNED.search(blob), item["id"])
                self.assertGreater(len(item["explanation"]), 40, item["id"])
                self.assertIn(item["audioText"][:2], item["explanation"] + item["prompt"], item["id"])

    def test_choice_exercises_have_four_clean_same_language_options(self) -> None:
        for _, lesson in lessons_of(self.units):
            for item in lesson["items"]:
                options = item.get("options")
                if item["type"] in ("speak", "match", "spell", "scramble", "dictate"):
                    self.assertIsNone(options, item["id"])
                    continue
                self.assertEqual(len(options), 4, item["id"])
                self.assertEqual(len(set(options)), 4, item["id"])
                self.assertIn(item["correctAnswer"], options, item["id"])
                self.assertEqual({bool(JAPANESE.search(o)) for o in options}.__len__(), 1, f"mixed languages {item['id']}")

    def test_cloze_blank_reconstructs_the_sentence(self) -> None:
        for _, lesson in lessons_of(self.units):
            cloze = lesson["items"][2]
            self.assertEqual(cloze["clozeSentence"].count("{{BLANK}}"), 1, cloze["id"])
            self.assertEqual(cloze["clozeSentence"].replace("{{BLANK}}", cloze["clozeTarget"]), cloze["prompt"])

    def test_scramble_and_dictation_solutions_rejoin(self) -> None:
        for _, lesson in lessons_of(self.units):
            scramble, dictate = lesson["items"][3], lesson["items"][5]
            self.assertEqual("".join(scramble["scrambleSolution"]), scramble["correctAnswer"])
            self.assertEqual("".join(dictate["dictateSolution"]), dictate["correctAnswer"])
            self.assertGreater(len(scramble["scrambleTokens"]), len(scramble["scrambleSolution"]))

    def test_spell_tiles_can_build_the_reading(self) -> None:
        for _, lesson in lessons_of(self.units):
            spell = lesson["items"][1]
            remaining = list(spell["tileBank"])
            for char in spell["correctAnswer"]:
                self.assertIn(char, remaining, spell["id"])
                remaining.remove(char)

    def test_web_curriculum_is_in_sync_with_units(self) -> None:
        web = json.loads((REPO_ROOT / "web" / "data" / "curriculum.json").read_text(encoding="utf-8"))
        self.assertEqual(len(web), 30)
        for unit, web_unit in zip(self.units, web):
            for lesson, web_lesson in zip(unit["lessons"], web_unit["lessons"]):
                self.assertEqual(lesson["id"], web_lesson["id"])
                self.assertEqual(lesson["vocabKeywords"], web_lesson["vocabKeywords"], lesson["id"])
                for exercise in web_lesson["exercises"]:
                    if exercise["type"] in ("select", "dialogue"):
                        self.assertEqual(len(exercise["options"]), 4, exercise["id"])
                        self.assertIn(exercise["correctAnswer"], exercise["options"], exercise["id"])


if __name__ == "__main__":
    unittest.main()
