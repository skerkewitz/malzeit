#!/usr/bin/env python3
"""Packs the release zip: the start scripts, the server, the built browser app and the tool of a
coding agent (ADR-6HK9Y1XX).

    python3 dev/package.py                 # release/malzeit-<version>.zip
    python3 dev/package.py --out other/    # somewhere else

Build the browser app first (build.sh does both). The version comes from web/package.json.
Everything in the zip sits in one folder, malzeit-<version>/, laid out as in the repository,
so its start scripts find the server and the server finds web/dist. Standard library only,
Python 3.9 or later.
"""

from __future__ import annotations

import argparse
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LICENCES = ["LICENSE", "LICENSE-fonts", "LICENSE-lucide", "LICENSE-mermaid", "LICENSE-packages"]
FILES = ["malzeit.sh", "malzeit.cmd", "README.md", *LICENCES, "server/run.py"]
# The build's list of the packages in it, which only dev/check_licences.py reads.
PACKAGE_LIST = "packages.json"
FOLDERS = ["server/malzeit_server", "agent/malzeit-room"]
SKIP_DIRS = {"__pycache__", "tests"}


def version() -> str:
    return json.loads((ROOT / "web" / "package.json").read_text(encoding="utf-8"))["version"]


def contents(dist: Path) -> list[tuple[Path, str]]:
    """The files of the release, each with its path inside the release folder."""
    files = [(ROOT / name, name) for name in FILES]
    for folder in FOLDERS:
        for path in sorted((ROOT / folder).rglob("*")):
            relative = path.relative_to(ROOT)
            if path.is_file() and not SKIP_DIRS.intersection(relative.parts) and path.suffix != ".pyc":
                files.append((path, relative.as_posix()))
    for path in sorted(dist.rglob("*")):
        if path.is_file() and path != dist / PACKAGE_LIST:
            files.append((path, "web/dist/" + path.relative_to(dist).as_posix()))
    return files


def package(dist: Path, out: Path) -> Path:
    if not (dist / "index.html").is_file():
        raise SystemExit(f"package: {dist} holds no built app; build it first (./build.sh, or npm run build in web/)")
    name = f"malzeit-{version()}"
    out.mkdir(parents=True, exist_ok=True)
    target = out / f"{name}.zip"
    with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for source, inside in contents(dist):
            info = zipfile.ZipInfo.from_file(source, f"{name}/{inside}")
            # The start script stays executable when unzipped on Linux and macOS.
            mode = 0o755 if inside.endswith(".sh") else 0o644
            info.external_attr = (0o100000 | mode) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            zf.writestr(info, source.read_bytes())
    return target


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Pack the malzeit release zip.")
    parser.add_argument("--dist", type=Path, default=ROOT / "web" / "dist", help="the built browser app (default: web/dist)")
    parser.add_argument("--out", type=Path, default=ROOT / "release", help="where the zip goes (default: release/)")
    args = parser.parse_args(argv)
    target = package(args.dist.resolve(), args.out.resolve())
    print(f"package: {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
