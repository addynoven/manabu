"""Filesystem layout shared by every build stage."""

from pathlib import Path

BUILD_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BUILD_DIR.parent
REPO_ROOT = DATA_DIR.parent
CACHE_DIR = BUILD_DIR / ".cache"
BUNDLE_DIR = DATA_DIR / "bundles"
SOURCES_FILE = BUILD_DIR / "sources.json"
