"""Pinned upstream source definitions and the download + verify step."""

from __future__ import annotations

import bz2
import gzip
import hashlib
import json
import shutil
import tarfile
import urllib.request
import zipfile
from dataclasses import dataclass
from pathlib import Path

from .paths import CACHE_DIR, REPO_ROOT, SOURCES_FILE


class SourceError(Exception):
    """Raised when a source cannot be fetched, verified or unpacked."""


@dataclass(frozen=True)
class Source:
    id: str
    name: str
    url: str
    sha256: str | None
    licence: str
    licence_url: str
    attribution: str
    homepage: str
    local: str | None = None

    @property
    def archive_name(self) -> str:
        return self.url.rsplit("/", 1)[-1].replace("%2B", "+")

    @property
    def directory(self) -> Path:
        return CACHE_DIR / self.id


def load_sources(path: Path = SOURCES_FILE) -> dict[str, Source]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {
        entry["id"]: Source(
            id=entry["id"],
            name=entry["name"],
            url=entry["url"],
            sha256=entry["sha256"],
            licence=entry["licence"],
            licence_url=entry["licenceUrl"],
            attribution=entry["attribution"],
            homepage=entry["homepage"],
            local=entry.get("local"),
        )
        for entry in raw["sources"]
    }


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def _download(source: Source) -> Path:
    source.directory.mkdir(parents=True, exist_ok=True)
    target = source.directory / source.archive_name
    if target.exists():
        return target
    request = urllib.request.Request(source.url, headers={"User-Agent": "manabu-content-build"})
    partial = target.with_suffix(target.suffix + ".part")
    with urllib.request.urlopen(request, timeout=120) as response, partial.open("wb") as out:
        shutil.copyfileobj(response, out)
    partial.rename(target)
    return target


def _safe_member(destination: Path, member_name: str) -> Path:
    resolved = (destination / member_name).resolve()
    if destination.resolve() not in resolved.parents and resolved != destination.resolve():
        raise SourceError(f"archive member escapes destination: {member_name}")
    return resolved


def _unpack(archive: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    name = archive.name
    if name.endswith(".zip"):
        with zipfile.ZipFile(archive) as bundle:
            for member in bundle.namelist():
                _safe_member(destination, member)
            bundle.extractall(destination)
    elif name.endswith((".tgz", ".tar.gz", ".tar.bz2")):
        with tarfile.open(archive) as bundle:
            for member in bundle.getmembers():
                _safe_member(destination, member.name)
                if member.issym() or member.islnk():
                    raise SourceError(f"archive contains a link: {member.name}")
            bundle.extractall(destination, filter="data")
    elif name.endswith(".bz2"):
        with bz2.open(archive, "rb") as src, (destination / name[:-4]).open("wb") as out:
            shutil.copyfileobj(src, out)
    elif name.endswith(".gz"):
        with gzip.open(archive, "rb") as src, (destination / name[:-3]).open("wb") as out:
            shutil.copyfileobj(src, out)
    else:
        shutil.copy(archive, destination / name)


def fetch_source(source: Source, repin: bool = False) -> Path:
    """Download, verify against the pinned hash and unpack. Returns the unpack dir."""
    if source.local:
        return REPO_ROOT / source.local
    archive = _download(source)
    actual = sha256_of(archive)
    if source.sha256 and source.sha256 != actual:
        raise SourceError(
            f"{source.id}: sha256 mismatch (pinned {source.sha256}, got {actual}). "
            "Upstream changed; review it and re-run with --repin."
        )
    if source.sha256 is None or repin:
        _write_pin(source.id, actual)
    unpacked = source.directory / "unpacked"
    if not unpacked.exists():
        _unpack(archive, unpacked)
    return unpacked


def _write_pin(source_id: str, digest: str) -> None:
    raw = json.loads(SOURCES_FILE.read_text(encoding="utf-8"))
    for entry in raw["sources"]:
        if entry["id"] == source_id:
            entry["sha256"] = digest
    SOURCES_FILE.write_text(json.dumps(raw, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
