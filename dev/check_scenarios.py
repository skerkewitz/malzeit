#!/usr/bin/env python3
"""List the scenarios of openspec/specs/ that no browser test proves, and the browser tests
that prove no scenario.

    python3 dev/check_scenarios.py           # the report
    python3 dev/check_scenarios.py --check   # the same, and exit 1 when it lists anything

A browser test in web/e2e/ starts its title with the name of the scenario it proves, as
"Paste twice: a rectangle lands under the pointer each time", or with several names separated
by "; " before the colon, as "Two objects; Take one out: Shift adds ... and takes it out".
A title may also be the scenario's name alone. A test that proves no scenario carries one of
these tags and keeps a title that says what it checks:

- @regression: a detail or a bug found once, under a requirement that has no scenario for it;
- @internal: a part of malzeit no spec describes, such as the tuning panel, the hook the
  tests read, or a measurement (the benchmark and the load test).

Scenarios that a browser cannot show are proven elsewhere: those of the capabilities `server`
and `room-server` by server/tests/, those of `room-agent` by agent/tests/, and the ones in ELSEWHERE below by the test named there, or
not at all, with the reason. The check fails when an entry of ELSEWHERE names a file that does
not exist, a scenario that does not exist, or a scenario that a browser test proves by now.

The titles come from Playwright itself (npx playwright test --list), so tests made in a loop
count with their real titles. Needs web/node_modules (npm ci in web/). Standard library only.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECS = ROOT / "openspec" / "specs"
WEB = ROOT / "web"

# Playwright's list gives the tags without their "@".
TAGS = {"regression", "internal"}

# Capabilities whose scenarios Python tests prove, server/tests/ and agent/tests/; a browser test may
# prove one too.
PROVEN_BY_PYTHON_TESTS = {"room-agent", "room-server", "server"}

# Scenarios no browser test proves, and why: the test that proves them, or the reason none can.
ELSEWHERE = {
    "A 48-megapixel photo": "web/tests/picture.test.ts, the pixel budget; a browser test would decode 48 million pixels",
    "A foreign sender": "web/tests/convergence.test.ts, a sender that is not malzeit",
    "A full HD screenshot": "web/tests/picture.test.ts, the pixel budget",
    "A server with a larger limit": "web/tests/session.test.ts, the limits the welcome names",
    "A small screenshot at 100%": "the browser tests run at device pixel ratio 2; 'Paste a screenshot' proves the rule there",
    "An image in the copy": "web/tests/clipboard.test.ts",
    "An old stroke": "web/tests/format.test.ts, strokes of versions 1 to 3",
    "At the limit": "web/tests/zoomSteps.test.ts",
    "Between two steps": "web/tests/zoomSteps.test.ts",
    "Default settings": "web/tests/smoothing.test.ts, the pen defaults",
    "Dragging a whole large board": "web/tests/session.test.ts, work in progress as large as a board",
    "Link for colleagues": "web/tests/room-links.test.ts; the browser tests open the server at 127.0.0.1 only",
    "No key twice": "web/tests/keys.test.ts; the table does not load with a key twice at one place",
    "Nine screens of handwriting": "web/tests/big-board.test.ts, kept by the browser and within the limits of a room",
    "Nothing new on the board": "web/tests/format.test.ts, every board in this version; that malzeit 0.2.0 refuses it is 0.2.0's code",
    "Strokes take little room": "web/tests/big-board.test.ts, the file of nine screens",
    "Text in a pill": "web/tests/shapes.test.ts, the text area of a pill; the browser tests compare no pictures",
    "Two resize one circle": "web/tests/convergence.test.ts, two resizes of one circle meeting in a room",
    "Two versions": "web/tests/convergence.test.ts, a browser of an older version",
    "Wobbly mouse path": "web/tests/smoothing.test.ts, the stroke builder",
    "Zoom in on a stroke": "not tested: every frame draws the objects anew at the zoom, and the browser tests compare no pictures",
}


def scenarios() -> dict[str, list[str]]:
    """Every scenario name, with the capabilities that have a scenario of that name."""
    found: dict[str, list[str]] = {}
    for spec in sorted(SPECS.glob("*/spec.md")):
        for line in spec.read_text(encoding="utf-8").splitlines():
            match = re.match(r"#### Scenario:\s*(.+?)\s*$", line)
            if match:
                found.setdefault(match.group(1), []).append(spec.parent.name)
    return found


def browser_tests() -> list[tuple[str, str, list[str]]]:
    """(file, title, tags) of every browser test, as Playwright lists them."""
    npx = shutil.which("npx")
    if not npx:
        raise SystemExit("check_scenarios: npx was not found")
    listed = subprocess.run(
        [npx, "playwright", "test", "--list", "--reporter=json"],
        cwd=str(WEB), capture_output=True, text=True,
    )
    try:
        report = json.loads(listed.stdout)
    except ValueError:
        raise SystemExit("check_scenarios: npx playwright test --list failed:\n" + listed.stderr) from None
    if report.get("errors"):
        raise SystemExit("check_scenarios: Playwright reports errors:\n" + json.dumps(report["errors"], indent=2))
    tests: list[tuple[str, str, list[str]]] = []

    def walk(suite: dict) -> None:
        for spec in suite.get("specs", []):
            tests.append((spec["file"], spec["title"], spec.get("tags", [])))
        for child in suite.get("suites", []):
            walk(child)

    for suite in report.get("suites", []):
        walk(suite)
    return tests


def named(title: str, known: dict[str, list[str]]) -> list[str]:
    """The scenarios a title names, or none when it does not start with scenario names."""
    if title in known:
        return [title]
    head, colon, _ = title.partition(": ")
    if not colon:
        return []
    names = head.split("; ")
    return names if all(name in known for name in names) else []


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Scenarios without a browser test, and browser tests without a scenario.")
    parser.add_argument("--check", action="store_true", help="exit 1 when anything is listed")
    args = parser.parse_args(argv)

    known = scenarios()
    proven: set[str] = set()
    without: list[str] = []
    tests = browser_tests()
    for file, title, tags in tests:
        names = named(title, known)
        proven.update(names)
        if not names and not TAGS.intersection(t.lstrip("@") for t in tags):
            without.append("%s: %s" % (file, title))

    problems: list[str] = []
    for name, reason in sorted(ELSEWHERE.items()):
        if name not in known:
            problems.append("ELSEWHERE names %r, which is no scenario" % name)
        elif name in proven:
            problems.append("ELSEWHERE names %r, which a browser test proves now: take it out" % name)
        for path in re.findall(r"(?:web|server)/tests/[\w./-]+\.(?:ts|py)", reason):
            if not (ROOT / path).is_file():
                problems.append("ELSEWHERE names %s for %r, which does not exist" % (path, name))

    missing = sorted(
        (caps, name) for name, caps in known.items()
        if name not in proven and name not in ELSEWHERE and not set(caps) <= PROVEN_BY_PYTHON_TESTS
    )
    shared = sorted(name for name, caps in known.items() if len(caps) > 1)

    print("check_scenarios: %d scenarios, %d browser tests" % (len(known), len(tests)))
    print("\nScenarios without a browser test (%d):" % len(missing))
    for caps, name in missing:
        print("  %s: %s" % (", ".join(sorted(set(caps))), name))
    print("\nBrowser tests without a scenario and without @regression or @internal (%d):" % len(without))
    for line in without:
        print("  " + line)
    if problems:
        print("\nProblems with ELSEWHERE (%d):" % len(problems))
        for line in problems:
            print("  " + line)
    if shared:
        print("\nNames used by several scenarios, so a test proves all of them (%d): %s" % (len(shared), ", ".join(shared)))
    failed = bool(missing or without or problems)
    if args.check and failed:
        print("\ncheck_scenarios: FAILED")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
