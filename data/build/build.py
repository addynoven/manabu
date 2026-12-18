#!/usr/bin/env python3
"""Entry point: python3 data/build/build.py <fetch|bundles|curriculum|check> [options]."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from manabu_build.cli import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
