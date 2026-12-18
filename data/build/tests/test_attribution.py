"""Attribution files must stay in step with sources.json and the sentence bundle."""

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from manabu_build.attribution import (
    ATTRIBUTION_FILE,
    CREDITS_JSON_FILE,
    credit_group,
    grouped_credits,
    load_reader_stories,
    project_and_reader_credits,
    render_all,
)
from manabu_build.paths import BUNDLE_DIR
from manabu_build.sources import load_sources


class AttributionTests(unittest.TestCase):
    def test_committed_files_match_generator_output(self) -> None:
        markdown, credits_json = render_all()
        self.assertEqual(ATTRIBUTION_FILE.read_text(encoding="utf-8"), markdown, "run build.py attribution")
        self.assertEqual(CREDITS_JSON_FILE.read_text(encoding="utf-8"), credits_json, "run build.py attribution")

    def test_every_source_is_credited_with_its_licence(self) -> None:
        text = ATTRIBUTION_FILE.read_text(encoding="utf-8")
        sources = load_sources()
        credited = {credit["id"] for credit in grouped_credits(sources)}
        self.assertEqual(credited, {credit_group(source) for source in sources.values()})
        for credit in grouped_credits(sources):
            self.assertIn(credit["licenceUrl"], text, credit["id"])
            self.assertIn(credit["attribution"], text, credit["id"])

    def test_manifest_sources_equal_sources_file(self) -> None:
        manifest = json.loads((BUNDLE_DIR / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(set(manifest["sources"]), set(load_sources()))

    def test_every_sentence_author_is_credited(self) -> None:
        text = ATTRIBUTION_FILE.read_text(encoding="utf-8")
        for sentence in json.loads((BUNDLE_DIR / "sentences.json").read_text(encoding="utf-8"))["items"]:
            self.assertIn(f"{sentence['author']} (", text)
            self.assertIn(f"{sentence['enAuthor']} (", text)

    def test_reader_story_sources_and_authors_are_credited(self) -> None:
        text = ATTRIBUTION_FILE.read_text(encoding="utf-8")
        project_and_reader_credits()  # raises if a story cites an uncredited source
        for story in load_reader_stories():
            for name in story["credits"]:
                self.assertIn(f"{name} (", text, story["id"])

    def test_grammar_example_authors_are_credited(self) -> None:
        text = ATTRIBUTION_FILE.read_text(encoding="utf-8")
        for point in json.loads((BUNDLE_DIR / "grammar.json").read_text(encoding="utf-8"))["items"]:
            for example in point["examples"]:
                self.assertIn(f"{example['author']} (", text, point["id"])
                self.assertIn(f"{example['enAuthor']} (", text, point["id"])

    def test_project_authored_data_is_listed(self) -> None:
        text = ATTRIBUTION_FILE.read_text(encoding="utf-8")
        self.assertIn("Manabu grammar points", text)
        self.assertIn("Manabu kanji mnemonics", text)


if __name__ == "__main__":
    unittest.main()
