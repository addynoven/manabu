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


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="build.py")
    commands = parser.add_subparsers(dest="command", required=True)
    fetch = commands.add_parser("fetch", help="download and verify upstream sources")
    fetch.add_argument("ids", nargs="*")
    fetch.add_argument("--repin", action="store_true")
    fetch.set_defaults(handler=_fetch)
    bundles = commands.add_parser("bundles", help="build content bundles from fetched sources")
    bundles.set_defaults(handler=_bundles)
    args = parser.parse_args(argv)
    return args.handler(args)
