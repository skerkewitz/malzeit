#!/usr/bin/env python3
"""Run every check CI runs, in CI's order, and stop at the first one that fails.

    python3 dev/verify.py               # everything
    python3 dev/verify.py --skip e2e    # everything but the browser tests
    python3 dev/verify.py server unit   # only these steps
    python3 dev/verify.py --list        # the steps and what each runs

CI is .github/workflows/check.yml. This script reads the versions of OpenSpec and ruff from
that file, so the two cannot drift apart; a check added there belongs here as well. At the
end it prints how long each step took, the step that failed, and its warnings again:

- a change in openspec/changes/ that is not archived. A pull request archives its change, and
  three were pushed without doing so. A change still being built is the harmless case, so
  this warns and does not fail;
- ruff left out, because neither ruff nor pipx is installed. CI runs it in any case.

The browser tests need Chromium once per machine (in web/: npx playwright install chromium).
They start a server of their own on a free port, or on the port MALZEIT_E2E_PORT names, so
two checkouts can run this script at the same time.

Needs Python 3.9 or later and Node.js 22.12 or later; standard library only.
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
GUIDE = ROOT / "guide"
WORKFLOW = ROOT / ".github" / "workflows" / "check.yml"

warnings: list[str] = []


class Skip(Exception):
    """A step that cannot run on this machine; the message says why."""


class Missing(Exception):
    """Something a step needs is not there; the step fails with this message."""


def say(text: str) -> None:
    print(text, flush=True)


def warn(text: str) -> None:
    warnings.append(text)
    say("verify: warning: " + text)


def pinned(what: str, pattern: str) -> str:
    """The version of a tool as CI's workflow names it."""
    match = re.search(pattern, WORKFLOW.read_text(encoding="utf-8"))
    if not match:
        raise Missing("%s no longer names the version of %s" % (WORKFLOW.relative_to(ROOT).as_posix(), what))
    return match.group(1)


def tool(name: str) -> str:
    """The full path of a program. On Windows npm and npx are batch files, which
    subprocess finds only by their full name."""
    path = shutil.which(name)
    if not path:
        raise Missing("%s was not found" % name)
    return path


def run(command: list[str], cwd: Path = ROOT, env: dict[str, str] | None = None) -> int:
    where = "" if cwd == ROOT else " (in %s/)" % cwd.relative_to(ROOT).as_posix()
    say("verify: $ %s%s" % (" ".join(command), where))
    return subprocess.run(command, cwd=str(cwd), env={**os.environ, "OPENSPEC_TELEMETRY": "0", **(env or {})}).returncode


def npm(*arguments: str, cwd: Path = WEB) -> int:
    return run([tool("npm"), *arguments], cwd)


def records() -> int:
    return run([sys.executable, "dev/check_adr.py", "--skip", "openspec/changes/archive"])


def openspec() -> int:
    version = pinned("OpenSpec", r"@fission-ai/openspec@([0-9][0-9A-Za-z.-]*)")
    changes = ROOT / "openspec" / "changes"
    for change in sorted(p.name for p in changes.iterdir() if p.is_dir() and p.name != "archive"):
        warn(
            "openspec/changes/%s is not archived. A pull request archives the change it builds "
            "(openspec-archive-change); leave it only while the change is not finished." % change
        )
    return run([tool("npx"), "-y", "@fission-ai/openspec@" + version, "validate", "--all", "--strict", "--no-interactive"])


def ruff() -> int:
    version = pinned("ruff", r"ruff==([0-9][0-9A-Za-z.]*)")
    arguments = ["check", "server", "dev", "agent"]
    installed = shutil.which("ruff")
    if installed:
        has = subprocess.run([installed, "--version"], capture_output=True, text=True).stdout.split()[-1:]
        if has != [version]:
            warn("ruff %s is installed and CI runs %s; their findings can differ." % ("".join(has) or "of an unknown version", version))
        return run([installed, *arguments])
    pipx = shutil.which("pipx")
    if pipx:
        return run([pipx, "run", "ruff==" + version, *arguments])
    raise Skip("neither ruff nor pipx is installed (pipx install ruff==%s). CI runs it." % version)


def server() -> int:
    return run([sys.executable, "-m", "unittest", "discover", "-s", "server/tests", "-t", "server"])


def agent() -> int:
    return run([sys.executable, "-m", "unittest", "discover", "-s", "agent/tests", "-t", "agent"])


def packages(folder: Path = WEB) -> int:
    lock = folder / "package-lock.json"
    installed = folder / "node_modules" / ".package-lock.json"
    if installed.is_file() and installed.stat().st_mtime >= lock.stat().st_mtime:
        say("verify: %s/node_modules is as new as package-lock.json; npm ci is not needed" % folder.name)
        return 0
    return npm("ci", cwd=folder)


def guide() -> int:
    return packages(GUIDE) or npm("run", "build", cwd=GUIDE)


def release_zip() -> int:
    # Into a folder of its own: release/ keeps the zip build.sh made.
    with tempfile.TemporaryDirectory() as out:
        return run([sys.executable, "dev/package.py", "--out", out])


def free_port() -> int:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


def e2e() -> int:
    port = os.environ.get("MALZEIT_E2E_PORT") or str(free_port())
    say("verify: the browser tests' server listens on port %s" % port)
    return run([tool("npm"), "run", "e2e"], WEB, {"MALZEIT_E2E_PORT": port})


# In CI's order: the jobs records-and-specs, server, web and e2e-part of check.yml. CI splits the
# browser tests into parts; here they run in one go.
STEPS = [
    ("records", "the decision records: dev/check_adr.py", records),
    ("openspec", "the specifications: openspec validate --all --strict, in CI's version", openspec),
    ("names", "no name is used that the glossary has replaced: dev/check_names.py", lambda: run([sys.executable, "dev/check_names.py"])),
    ("citations", "the code's comments cite requirements that exist: dev/check_citations.py", lambda: run([sys.executable, "dev/check_citations.py"])),
    ("guide", "the user guide, its links and pictures: npm run build in guide/, after npm ci when needed", guide),
    ("ruff", "Python lint: ruff check server dev agent, in CI's version", ruff),
    ("server", "the server tests: unittest discover in server/tests", server),
    ("agent", "the tests of the coding agent's tool: unittest discover in agent/tests", agent),
    ("packages", "npm ci in web/, when node_modules is missing or older than package-lock.json", packages),
    ("types", "types: npm run check (svelte-check)", lambda: npm("run", "check")),
    ("knip", "dead code: npm run knip", lambda: npm("run", "knip")),
    ("jscpd", "duplicate code: npm run jscpd", lambda: npm("run", "jscpd")),
    ("scenarios", "every scenario has a browser test and every test a scenario: dev/check_scenarios.py", lambda: run([sys.executable, "dev/check_scenarios.py", "--check"])),
    ("build", "the build into web/dist: npm run build", lambda: npm("run", "build")),
    ("licences", "the licence text of every package in the build: dev/check_licences.py", lambda: run([sys.executable, "dev/check_licences.py"])),
    ("unit", "the unit tests, also of the built files: npm test", lambda: npm("test")),
    ("zip", "the release zip: dev/package.py, into a temporary folder", release_zip),
    ("e2e", "the browser tests on the build: npm run e2e", e2e),
]
NAMES = [name for name, _, _ in STEPS]


def chosen(only: list[str], skip: list[str]) -> list[str]:
    skipped = [name for part in skip for name in part.split(",") if name]
    unknown = [name for name in only + skipped if name not in NAMES]
    if unknown:
        raise SystemExit("verify: no step is called %s; the steps are %s" % (", ".join(unknown), ", ".join(NAMES)))
    return [name for name in NAMES if (not only or name in only) and name not in skipped]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run every check CI runs and stop at the first that fails.")
    parser.add_argument("steps", nargs="*", metavar="STEP", help="run only these steps (default: all)")
    parser.add_argument("--skip", action="append", default=[], metavar="STEP", help="leave a step out; can be repeated")
    parser.add_argument("--list", action="store_true", help="list the steps and exit")
    args = parser.parse_args(argv)
    if args.list:
        for name, what, _ in STEPS:
            print("%-9s %s" % (name, what))
        return 0
    todo = chosen(args.steps, args.skip)

    results: list[tuple[str, str, str]] = []  # step, outcome, time or reason
    failed = None
    begin = time.monotonic()
    for name, what, step in STEPS:
        if name not in todo:
            continue
        if failed:
            results.append((name, "not run", ""))
            continue
        say("\nverify: == %s: %s" % (name, what))
        start = time.monotonic()
        try:
            code = step()
        except Skip as reason:
            warn("%s was SKIPPED: %s" % (name, reason))
            results.append((name, "SKIPPED", ""))
            continue
        except Missing as reason:
            say("verify: %s" % reason)
            code = 127
        except KeyboardInterrupt:
            code = 130
        results.append((name, "ok" if code == 0 else "FAILED", "%.1f s" % (time.monotonic() - start)))
        if code != 0:
            failed = (name, code)

    say("\nverify: summary")
    for name, outcome, took in results:
        say("  %-8s %-9s %8s" % (outcome, name, took))
    left_out = [name for name in NAMES if name not in todo]
    if left_out:
        say("  left out on request: " + ", ".join(left_out))
    for text in warnings:
        say("verify: warning: " + text)
    total = "%.0f s" % (time.monotonic() - begin)
    if failed:
        say("verify: FAILED at the step %s (exit code %d) after %s" % (failed[0], failed[1], total))
        return 1
    skipped = [name for name, outcome, _ in results if outcome == "SKIPPED"]
    passed = "every check passed" if not left_out + skipped else "the checks that ran passed"
    say("verify: %s in %s%s" % (passed, total, "; SKIPPED: " + ", ".join(skipped) if skipped else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
