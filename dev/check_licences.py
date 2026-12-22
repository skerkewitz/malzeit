#!/usr/bin/env python3
"""Check that the licence text of every package in the built app is in the release zip.

    python3 dev/check_licences.py                 # web/dist
    python3 dev/check_licences.py --dist other/   # another build

Build the browser app first. The build lists the packages with code in it in
web/dist/packages.json (web/vite.config.ts), so a package that only comes in with another one
counts too, and one that is installed but not in the build does not.

For each package the licence file it was installed with is read from web/node_modules, and its
text has to be in one of the licence files dev/package.py puts into the zip; only line breaks
and spaces may differ. An update that changes a licence, or the year in it, is found this way
as well. Code of others inside a package is not found when its licence file does not say so:
Mermaid lists its own in THIRD_PARTY_NOTICES, which LICENSE-mermaid carries; look at that file
when Mermaid is updated.

Prints what is missing and exits with 1, or prints how many packages it checked and exits with
0. Standard library only, Python 3.9 or later.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from package import LICENCES, PACKAGE_LIST

ROOT = Path(__file__).resolve().parent.parent
ADD_TO = "LICENSE-packages"
LICENCE_FILE = re.compile(r"(licen[sc]e|copying)(\.(md|txt))?$", re.IGNORECASE)
# Vite's licence file goes on with those of the packages in Vite itself, a build tool. The
# helpers it adds to the app hold none of them.
BUILD_TOOL_PART = "# Licenses of bundled dependencies"


def words(text: str) -> str:
    return " ".join(text.split())


def problems(packages: list[str], web: Path, root: Path) -> list[str]:
    """What is wrong, one line each. `packages` are folders relative to `web`."""
    found = []
    texts = []
    for name in LICENCES:
        if (root / name).is_file():
            texts.append(words((root / name).read_text(encoding="utf-8")))
        else:
            found.append("%s is missing, and dev/package.py puts it into the zip" % name)
    for package in packages:
        folder = web / package
        if "node_modules/" not in package or not folder.is_dir():
            found.append("%r is in the build, and no installed package was found for it: see packageOf in web/vite.config.ts" % package)
            continue
        about = json.loads((folder / "package.json").read_text(encoding="utf-8"))
        name = "%s %s" % (about.get("name", package), about.get("version", ""))
        files = sorted(p for p in folder.iterdir() if p.is_file() and LICENCE_FILE.match(p.name))
        own = [words(p.read_text(encoding="utf-8").split(BUILD_TOOL_PART)[0]) for p in files]
        if not any(own):
            found.append(
                "%s is in the build and was installed without a licence file (its package.json says %s): "
                "find its licence and decide how to carry it" % (name, about.get("license", "nothing"))
            )
        for file, text in zip(files, own):
            if text and not any(text in there for there in texts):
                found.append(
                    "%s is in the build, and its licence text is in none of %s: add the text of web/%s/%s to %s, "
                    "under the package's name" % (name, ", ".join(LICENCES), package, file.name, ADD_TO)
                )
    return found


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Check the licences of the packages in the built app.")
    parser.add_argument("--dist", type=Path, default=ROOT / "web" / "dist", help="the built browser app (default: web/dist)")
    args = parser.parse_args(argv)
    listed = args.dist / PACKAGE_LIST
    if not listed.is_file():
        print("check_licences: %s is missing; build the app first (npm run build in web/)" % listed, file=sys.stderr)
        return 1
    packages = json.loads(listed.read_text(encoding="utf-8"))
    if not packages:
        print("check_licences: %s names no package, and Svelte at least is in every build" % listed, file=sys.stderr)
        return 1
    found = problems(packages, ROOT / "web", ROOT)
    for problem in found:
        print("check_licences: " + problem, file=sys.stderr)
    if found:
        return 1
    print("check_licences: the licence texts of all %d packages in the build are there" % len(packages))
    return 0


if __name__ == "__main__":
    sys.exit(main())
