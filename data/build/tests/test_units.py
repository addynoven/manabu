"""Pure-function tests for the build stages (no network, no cache needed)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from manabu_build.kanji import is_kanji, kanji_in_words
from manabu_build.pitch import classify_pattern, count_morae, lookup_pitch, parse_accents
from manabu_build.readings import chunk_tokens
from manabu_build.sentences import (
    LICENCE_BY,
    LICENCE_CC0,
    is_teachable_english,
    is_teachable_japanese,
    licence_for,
    pick_translation,
)
from manabu_build.strokes import parse_stroke_paths
from manabu_build.vocab import clean_gloss, summarise_senses


class PitchTests(unittest.TestCase):
    def test_small_kana_fuse_into_one_mora(self) -> None:
        self.assertEqual(count_morae("きょう"), 2)
        self.assertEqual(count_morae("がっこう"), 4)

    def test_pattern_names(self) -> None:
        self.assertEqual(classify_pattern(0, 3), "heiban")
        self.assertEqual(classify_pattern(1, 3), "atamadaka")
        self.assertEqual(classify_pattern(2, 3), "nakadaka")
        self.assertEqual(classify_pattern(3, 3), "odaka")

    def test_lookup_drops_impossible_downsteps(self) -> None:
        accents = {("橋", "はし"): [2, 5]}
        self.assertEqual(lookup_pitch(accents, "橋", "はし"), [{"drop": 2, "pattern": "odaka"}])

    def test_unknown_word_has_no_pitch(self) -> None:
        self.assertEqual(lookup_pitch({}, "猫", "ねこ"), [])

    def test_parse_accents(self, ) -> None:
        import tempfile

        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "accents.txt"
            path.write_text("会う\tあう\t1\nbad line\n猫\tねこ\t1,0\n", encoding="utf-8")
            parsed = parse_accents(path)
        self.assertEqual(parsed[("猫", "ねこ")], [1, 0])
        self.assertEqual(len(parsed), 2)


class SentenceFilterTests(unittest.TestCase):
    def test_accepts_plain_japanese_sentence(self) -> None:
        self.assertTrue(is_teachable_japanese("私は毎朝コーヒーを飲みます。"))

    def test_rejects_latin_digits_and_missing_terminator(self) -> None:
        self.assertFalse(is_teachable_japanese("私はTomです。"))
        self.assertFalse(is_teachable_japanese("私は三時に行きます"))
        self.assertFalse(is_teachable_japanese("はい。"))

    def test_english_length_limit(self) -> None:
        self.assertTrue(is_teachable_english("Hello."))
        self.assertFalse(is_teachable_english("x" * 200))

    def test_licence_prefers_cc0_marker(self) -> None:
        self.assertEqual(licence_for("1", {"1"}), LICENCE_CC0)
        self.assertEqual(licence_for("2", {"1"}), LICENCE_BY)

    def test_translation_skips_unauthored_and_long(self) -> None:
        links = {"10": ["20", "21"]}
        english = {"21": ("Good.", "someone")}
        self.assertEqual(pick_translation("10", links, english), ("21", "Good.", "someone"))
        self.assertIsNone(pick_translation("11", links, english))


class VocabHelperTests(unittest.TestCase):
    def test_clean_gloss_drops_notes(self) -> None:
        self.assertEqual(clean_gloss("to eat (food)"), "to eat")

    def test_summaries_are_unique_and_limited(self) -> None:
        senses = [{"gloss": [{"text": "a"}, {"text": "b"}, {"text": "c"}]}] * 2 + [
            {"gloss": [{"text": "d"}]},
            {"gloss": [{"text": "e"}]},
            {"gloss": [{"text": "f"}]},
        ]
        self.assertEqual(summarise_senses(senses), ["a; b", "d", "e"])

    def test_kanji_levels_keep_easiest(self) -> None:
        words = [{"word": "会う", "jlpt": 5}, {"word": "会議", "jlpt": 3}]
        self.assertEqual(kanji_in_words(words)["会"], 5)
        self.assertTrue(is_kanji("会"))
        self.assertFalse(is_kanji("あ"))


class ChunkAndStrokeTests(unittest.TestCase):
    def test_particles_attach_to_previous_token(self) -> None:
        tokens = ["冷たい", "ホットコーヒー", "を", "飲みます", "。"]
        self.assertEqual(chunk_tokens(tokens), ["冷たい", "ホットコーヒーを", "飲みます。"])

    def test_chunks_rejoin_to_sentence(self) -> None:
        tokens = ["私", "は", "学生", "です", "。"]
        self.assertEqual("".join(chunk_tokens(tokens)), "私は学生です。")

    def test_stroke_paths_are_ordered(self) -> None:
        svg = '<path id="kvg:00031-s2" kvg:type="x" d="M2,2"/><path id="kvg:00031-s1" d="M1,1"/>'
        self.assertEqual(parse_stroke_paths(svg), ["M1,1", "M2,2"])


if __name__ == "__main__":
    unittest.main()
