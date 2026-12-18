"""Integrity tests over the committed bundles (CI runs these without any download)."""

import hashlib
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from manabu_build.paths import BUNDLE_DIR

PLACEHOLDER = ("antonym phrase", "different meaning", "incorrect pronunciation")


def load(name: str) -> dict:
    return json.loads((BUNDLE_DIR / f"{name}.json").read_text(encoding="utf-8"))


class ManifestTests(unittest.TestCase):
    def test_hashes_and_counts_match_files(self) -> None:
        manifest = json.loads((BUNDLE_DIR / "manifest.json").read_text(encoding="utf-8"))
        for name, info in manifest["bundles"].items():
            data = (BUNDLE_DIR / info["file"]).read_bytes()
            self.assertEqual(hashlib.sha256(data).hexdigest(), info["sha256"], name)
            self.assertEqual(len(json.loads(data)["items"]), info["count"], name)

    def test_every_source_is_pinned(self) -> None:
        manifest = json.loads((BUNDLE_DIR / "manifest.json").read_text(encoding="utf-8"))
        for source_id, source in manifest["sources"].items():
            self.assertTrue(source["sha256"], f"{source_id} has no pinned sha256")


class VocabBundleTests(unittest.TestCase):
    def setUp(self) -> None:
        self.words = load("vocab")["items"]

    def test_scale_and_levels(self) -> None:
        self.assertGreaterEqual(len(self.words), 5000)
        self.assertEqual({w["jlpt"] for w in self.words}, {1, 2, 3, 4, 5})

    def test_ids_unique_and_fields_present(self) -> None:
        self.assertEqual(len({w["id"] for w in self.words}), len(self.words))
        for word in self.words:
            self.assertTrue(word["word"] and word["reading"] and word["meanings"], word["id"])

    def test_pitch_is_real_not_cyclic(self) -> None:
        with_pitch = [w for w in self.words if w["pitch"]]
        self.assertGreater(len(with_pitch) / len(self.words), 0.7)
        patterns = {p["pattern"] for w in with_pitch for p in w["pitch"]}
        self.assertEqual(patterns, {"heiban", "atamadaka", "nakadaka", "odaka"})

    def test_no_placeholder_meanings(self) -> None:
        for word in self.words:
            for meaning in word["meanings"]:
                self.assertNotIn(meaning.lower(), PLACEHOLDER)


class SentenceBundleTests(unittest.TestCase):
    def setUp(self) -> None:
        self.bundle = load("sentences")
        self.by_id = {s["id"]: s for s in self.bundle["items"]}

    def test_every_sentence_is_attributed_and_licensed(self) -> None:
        for sentence in self.bundle["items"]:
            self.assertTrue(sentence["author"] and sentence["enAuthor"], sentence["id"])
            self.assertIn(sentence["licence"], {"CC0-1.0", "CC-BY-2.0-FR"})
            self.assertIn(sentence["enLicence"], {"CC0-1.0", "CC-BY-2.0-FR"})

    def test_chunks_rejoin_and_surface_is_in_sentence(self) -> None:
        for sentence in self.bundle["items"]:
            self.assertEqual("".join(sentence["chunks"]), sentence["jp"], sentence["id"])
        for word_id, links in self.bundle["links"].items():
            for sentence_id, surface in links:
                self.assertIn(surface, self.by_id[sentence_id]["jp"], word_id)

    def test_links_reference_known_words(self) -> None:
        word_ids = {w["id"] for w in load("vocab")["items"]}
        self.assertTrue(set(self.bundle["links"]) <= word_ids)
        self.assertGreater(len(self.bundle["links"]), 4000)


class KanjiAndStrokeTests(unittest.TestCase):
    def test_every_kanji_has_strokes_except_known_gaps(self) -> None:
        kanji = {k["char"] for k in load("kanji")["items"]}
        stroked = {s["char"] for s in load("strokes")["items"]}
        self.assertLessEqual(len(kanji - stroked), 5)
        self.assertTrue(stroked <= kanji)

    def test_stroke_count_matches_path_count_for_most(self) -> None:
        counts = {k["char"]: k["strokeCount"] for k in load("kanji")["items"]}
        strokes = load("strokes")["items"]
        matching = sum(1 for s in strokes if counts[s["char"]] == len(s["strokes"]))
        self.assertGreater(matching / len(strokes), 0.95)


if __name__ == "__main__":
    unittest.main()
