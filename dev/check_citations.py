#!/usr/bin/env python3
"""Check that the comments of the code cite requirements that exist.

    python3 dev/check_citations.py

A comment names the rule it follows as `layout spec, "The grid"`: the capability in
openspec/specs/, and in quotes a requirement or a scenario of its spec. This finds every such
citation in web/src/, server/malzeit_server/ and agent/malzeit-room/, also one that runs over several lines, and
fails when there is no such capability, or its spec has no requirement or scenario of that
name. These forms are read as well:

- several names: `sticky-notes spec, "Opening a link" and "Ticking a box"`;
- several specs, which must all have the name: `sticky-notes and shape-text specs, "..."`;
- the capability with a capital, at the start of a sentence, and without the comma.

A spec cited without a name in quotes right after it is not checked. Standard library only.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CODE = ("web/src", "server/malzeit_server", "agent/malzeit-room")
SUFFIXES = {".ts", ".svelte", ".css", ".py"}

# The end of a comment's line and what the next one starts with: //, *, # or nothing.
BREAK = re.compile(r"\s*\n[ \t]*(?://+|\*(?!/)|#+)?[ \t]*")
NAME = r'"[^"]+"'
MORE = r"(?:,? and |, |; )"
CITATION = re.compile(
    r"(?:(?P<one>[A-Za-z][\w-]*) spec|(?P<several>[A-Za-z][\w-]*(?:(?:, | and )[a-z][\w-]*)*) specs)"
    r",? (?P<names>%s(?:%s%s)*)" % (NAME, MORE, NAME)
)


def names_of(specs: Path) -> dict[str, set[str]]:
    """The requirements and scenarios of every capability."""
    return {
        spec.parent.name: set(re.findall(r"^#{3,4} (?:Requirement|Scenario):\s*(.+?)\s*$", spec.read_text(encoding="utf-8"), re.M))
        for spec in specs.glob("*/spec.md")
    }


def citations(text: str) -> list[tuple[int, str, str]]:
    """(line, capability, name) of every citation in a file's text."""
    # Each line break becomes one space; `starts` keeps where in the joined text a line begins.
    parts: list[str] = []
    starts = [0]
    length = end = 0
    for gap in BREAK.finditer(text):
        parts += [text[end:gap.start()], " "]
        length += gap.start() - end + 1
        starts += [length] * gap.group().count("\n")
        end = gap.end()
    joined = "".join(parts) + text[end:]
    found = []
    for match in CITATION.finditer(joined):
        line = sum(start <= match.start() for start in starts)
        capabilities = [match["one"]] if match["one"] else re.split(r", | and ", match["several"])
        for capability in capabilities:
            for name in re.findall(NAME, match["names"]):
                found.append((line, capability[0].lower() + capability[1:], name.strip('"')))
    return found


def check(root: Path) -> tuple[int, list[str]]:
    """How many citations there are, and what is wrong with them."""
    known = names_of(root / "openspec" / "specs")
    count = 0
    problems: list[str] = []
    for folder in CODE:
        for path in sorted((root / folder).rglob("*")):
            if path.suffix not in SUFFIXES:
                continue
            for line, capability, name in citations(path.read_text(encoding="utf-8")):
                count += 1
                if name in known.get(capability, ()):
                    continue
                where = "%s:%d" % (path.relative_to(root).as_posix(), line)
                if capability not in known:
                    problems.append('%s cites the %s spec, "%s": there is no such spec' % (where, capability, name))
                    continue
                others = sorted(other for other, names in known.items() if name in names)
                hint = "; it is in " + ", ".join(others) if others else ""
                problems.append('%s cites the %s spec, "%s": the spec has no such requirement or scenario%s' % (where, capability, name, hint))
    return count, problems


def main() -> int:
    count, problems = check(ROOT)
    for problem in problems:
        print("check_citations: " + problem)
    if not count:
        print("check_citations: found no citation at all")
        return 1
    print("check_citations: %d citations, %d wrong" % (count, len(problems)))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
