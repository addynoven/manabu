"""Command line dispatch for the content build."""

from __future__ import annotations

import argparse

from .bundles import build_all, write_bundles
from .sources import SourceError, fetch_source, load_sources


def _fetch(args: argparse.Namespace) -> int:
    sources = load_sources()
    selected = args.ids or list(sources)
    for source_id in selected:
        try:
            path = fetch_source(sources[source_id], repin=args.repin)
        except SourceError as error:
            print(f"error: {error}")
            return 1
        print(f"ok {source_id} -> {path}")
    return 0


def _bundles(_: argparse.Namespace) -> int:
    manifest = write_bundles(build_all())
    for name, info in manifest["bundles"].items():
        print(f"{name}: {info['count']} items, {info['bytes']} bytes")
    return 0


def _curriculum(_: argparse.Namespace) -> int:
    from .curriculum.generate import UNITS_DIR, generate_units
    from .jsonio import write_json

    units = generate_units()
    write_json(UNITS_DIR / "units.json", units)
    for unit in units:
        write_json(UNITS_DIR / f"unit{unit['unitNumber']:02d}.json", unit)
    lessons = sum(len(u["lessons"]) for u in units)
    print(f"{len(units)} units, {lessons} lessons")
    return 0


def _draft(args: argparse.Namespace) -> int:
    from .drafting.omlx import DraftingUnavailable
    from .drafting.tasks import draft_grammar, draft_mnemonics

    try:
        count = draft_grammar(args.limit) if args.what == "grammar" else draft_mnemonics(tuple(args.levels), args.limit)
    except DraftingUnavailable as error:
        print(f"error: {error}")
        return 1
    print(f"{count} drafts written; review before marking them reviewed")
    return 0


def _attribution(_: argparse.Namespace) -> int:
    from .attribution import write_all

    write_all()
    print("wrote data/ATTRIBUTION.md and web credits data")
    return 0


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="build.py")
    commands = parser.add_subparsers(dest="command", required=True)
    fetch = commands.add_parser("fetch", help="download and verify upstream sources")
    fetch.add_argument("ids", nargs="*")
    fetch.add_argument("--repin", action="store_true")
    fetch.set_defaults(handler=_fetch)
    bundles = commands.add_parser("bundles", help="build content bundles from fetched sources")
    bundles.set_defaults(handler=_bundles)
    curriculum = commands.add_parser("curriculum", help="regenerate data/units from bundles")
    curriculum.set_defaults(handler=_curriculum)
    attribution = commands.add_parser("attribution", help="regenerate ATTRIBUTION.md and web credits data")
    attribution.set_defaults(handler=_attribution)
    draft = commands.add_parser("draft", help="draft grammar explanations or kanji mnemonics with the local oMLX model")
    draft.add_argument("what", choices=["grammar", "mnemonics"])
    draft.add_argument("--limit", type=int, default=None)
    draft.add_argument("--levels", type=int, nargs="+", default=[5, 4], help="kanji JLPT levels for mnemonics")
    draft.set_defaults(handler=_draft)
    args = parser.parse_args(argv)
    return args.handler(args)
