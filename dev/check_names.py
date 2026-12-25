#!/usr/bin/env python3
"""Check that nothing uses a name that the glossary has replaced.

    python3 dev/check_names.py

The section "Names that are gone" of docs/glossary.md has a table whose first column holds the old names in
quotes. This looks for each of them in the specs, the documents for people, the comments and texts of
the code and the titles of the tests, also over a line break, and fails where one is left. Upper and lower case count,
so that "Keep the tool" does not forbid "to keep the tool active". An official name from the last column may hold an old one,
as "connect dots around the" holds "dots around the".

Decision records, archived and open changes and the glossary itself may name what is gone. Standard library only.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GLOSSARY = "docs/glossary.md"
SECTION = "## Names that are gone"
WHERE = (
    "README.md", "CLAUDE.md", "web/CLAUDE.md", "docs/vision.md", "docs/ui-philosophy.md", "docs/missing-features.md",
    "openspec/config.yaml", "openspec/specs", "agent/malzeit-room", "web/src", "web/e2e", "web/tests", "guide/pages", "guide/.vitepress/config.ts",
)
SUFFIXES = {".md", ".yaml", ".ts", ".svelte", ".css", ".py", ".json"}
# A line's end with the indent, comment sign or list sign of the next line: any run of these is one space.
GAP = r"(?:\s|(?<=\s)(?://+|\*|#+)(?=\s))+"


def gone(glossary: str) -> list[tuple[str, str]]:
    """(old name, official name) of the glossary's table."""
    _, _, section = glossary.partition(SECTION + "\n")
    found = []
    for line in section.split("\n## ")[0].splitlines():
        if not line.startswith("|"):
            continue
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        found += [(name, cells[-1]) for name in re.findall(r'"([^"]+)"', cells[0])]
    return found


def uses(text: str, names: list[tuple[str, str]]) -> list[tuple[int, str, str]]:
    """(line, old name, official name) of every old name in a file's text."""
    official = [re.compile(r"\b%s" % GAP.join(map(re.escape, name.split())), re.I) for name in {new for _, new in names}]
    allowed = [match.span() for pattern in official for match in pattern.finditer(text)]
    found = []
    for old, new in names:
        for match in re.finditer(r"(?<!\w)%s(?!\w)" % GAP.join(map(re.escape, old.split())), text):
            if not any(start <= match.start() < end for start, end in allowed):
                found.append((text.count("\n", 0, match.start()) + 1, old, new))
    return sorted(found)


def check(root: Path) -> tuple[int, list[str]]:
    """How many old names the glossary has, and where they are still used."""
    names = gone((root / GLOSSARY).read_text(encoding="utf-8"))
    problems = []
    for where in WHERE:
        top = root / where
        for path in [top] if top.is_file() else sorted(top.rglob("*")):
            if path.suffix not in SUFFIXES or not path.is_file():
                continue
            for line, old, new in uses(path.read_text(encoding="utf-8"), names):
                problems.append('%s:%d says "%s": the name is %s' % (path.relative_to(root).as_posix(), line, old, new))
    return len(names), problems


def main() -> int:
    count, problems = check(ROOT)
    for problem in problems:
        print("check_names: " + problem)
    if not count:
        print('check_names: found no old name under "%s" in %s' % (SECTION.lstrip("# "), GLOSSARY))
        return 1
    print("check_names: %d names that are gone, used %d times" % (count, len(problems)))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
