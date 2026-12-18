"""Grammar, kanji component and mnemonic bundles (committed outputs, no downloads)."""

import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from manabu_build.grammar import GRAMMAR_DIR
from manabu_build.paths import BUNDLE_DIR

JAPANESE = re.compile(r"[぀-ヿ一-龯]")


def load(name: str) -> dict:
    return json.loads((BUNDLE_DIR / f"{name}.json").read_text(encoding="utf-8"))


class GrammarBundleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.points = load("grammar")["items"]
        cls.sentence_ids = {s["id"] for s in load("sentences")["items"]}
        cls.curated = {p["id"]: p for p in json.loads((GRAMMAR_DIR / "points.json").read_text(encoding="utf-8"))["points"]}

    def test_covers_n5_to_n3_with_enough_points(self) -> None:
        self.assertGreaterEqual(len(self.points), 55)
        self.assertEqual({p["level"] for p in self.points}, {5, 4, 3})
        self.assertEqual({p["id"] for p in self.points}, set(self.curated))

    def test_every_point_has_real_attributed_examples(self) -> None:
        for point in self.points:
            self.assertGreaterEqual(len(point["examples"]), 3, point["id"])
            regex = re.compile(self.curated[point["id"]]["regex"])
            for example in point["examples"]:
                self.assertIn(example["sentenceId"], self.sentence_ids, point["id"])
                self.assertTrue(regex.search(example["jp"]), f"{point['id']} example does not use the pattern")
                self.assertIn(example["span"], example["jp"])
                self.assertTrue(example["author"] and example["enAuthor"] and example["en"])

    def test_exercises_are_answerable(self) -> None:
        for point in self.points:
            cloze, scramble = point["exercises"]
            self.assertEqual(cloze["clozeSentence"].count("{{BLANK}}"), 1, point["id"])
            self.assertEqual(cloze["clozeSentence"].replace("{{BLANK}}", cloze["correctAnswer"]), cloze["prompt"])
            self.assertEqual(len(set(cloze["options"])), 4, point["id"])
            self.assertIn(cloze["correctAnswer"], cloze["options"])
            self.assertEqual("".join(scramble["scrambleSolution"]), scramble["correctAnswer"])
            self.assertEqual(sorted(scramble["scrambleTokens"]), sorted(scramble["scrambleSolution"]))

    def test_explanations_are_drafted_and_flagged(self) -> None:
        for point in self.points:
            self.assertIn(point["explanationStatus"], {"draft", "reviewed"}, point["id"])
            self.assertGreater(len(point["explanation"]), 40, point["id"])
            self.assertNotRegex(point["explanation"], r"[*#`]", point["id"])


class KanjiComponentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.kanji = load("kanji")["items"]

    def test_entries_carry_radical_and_named_components(self) -> None:
        with_radical = [k for k in self.kanji if k["radical"]]
        self.assertGreater(len(with_radical) / len(self.kanji), 0.99)
        parts = [c for k in self.kanji for c in k["components"]]
        named = sum(1 for c in parts if c["name"])
        self.assertGreater(named / len(parts), 0.9, "most components should have an English name")

    def test_components_match_radical_list(self) -> None:
        for entry in self.kanji:
            self.assertEqual([c["char"] for c in entry["components"]], entry["radicals"], entry["char"])


class MnemonicTests(unittest.TestCase):
    def test_mnemonics_cover_frequent_n5_kanji_and_are_flagged(self) -> None:
        kanji = {k["char"]: k for k in load("kanji")["items"]}
        items = load("mnemonics")["items"]
        covered = {i["char"] for i in items}
        n5 = sorted((k for k in kanji.values() if k["jlpt"] == 5 and k["meanings"]), key=lambda k: k["frequencyRank"] or 9999)
        most_frequent = {k["char"] for k in n5[:250]}
        self.assertEqual(most_frequent - covered, set(), "the 250 most frequent N5 kanji need a mnemonic")
        for item in items:
            self.assertIn(item["char"], kanji)
            self.assertIn(item["status"], {"draft", "reviewed"})
            self.assertGreater(len(item["mnemonic"]), 20, item["char"])
            self.assertNotRegex(item["mnemonic"], r"[*#`]", item["char"])


if __name__ == "__main__":
    unittest.main()
