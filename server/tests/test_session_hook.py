"""Tests for .claude/hooks/session-start.sh, which warns at the start of a Claude Code session
when the checkout is not set up. Each runs the hook on a small made-up checkout."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HOOK = Path(__file__).resolve().parents[2] / ".claude" / "hooks" / "session-start.sh"
SH = shutil.which("sh")
OUTDATED = "web/node_modules is out of date: run npm ci in web/."

PROJECT = {"name": "malzeit-web", "version": "0.1.0"}
LOCKED = {
    "": PROJECT,
    "node_modules/one": {"version": "1.2.3"},
    "node_modules/one/node_modules/two": {"version": "2.0.0", "dev": True},
    "node_modules/other-system": {"version": "3.0.0", "optional": True, "os": ["aix"]},
}


@unittest.skipUnless(SH, "there is no sh on this machine")
class SessionHookTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "a checkout"
        self.write(".claude/skills/sker-pr/SKILL.md", "")
        self.lock("web/package-lock.json", LOCKED)
        # What npm ci leaves behind: no entry for the project, none for another system's package.
        self.installed = {path: LOCKED[path] for path in list(LOCKED)[1:3]}

    def write(self, name: str, text: str) -> None:
        file = self.root / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text, encoding="utf-8")

    def lock(self, name: str, packages: dict) -> None:
        self.write(name, json.dumps({"lockfileVersion": 3, "packages": packages}))

    def install(self, packages: dict) -> None:
        self.lock("web/node_modules/.package-lock.json", packages)

    def warning(self, path: str | None = None) -> str:
        """What the hook tells the user and the model; empty when it prints nothing."""
        if path is None:
            path = os.path.dirname(sys.executable) + os.pathsep + os.environ.get("PATH", "")
        env = {**os.environ, "CLAUDE_PROJECT_DIR": str(self.root), "PATH": path}
        done = subprocess.run([SH, str(HOOK)], input="{}", capture_output=True, text=True, env=env, timeout=60)
        self.assertEqual((done.returncode, done.stderr), (0, ""))
        if not done.stdout:
            return ""
        said = json.loads(done.stdout)
        self.assertEqual(said["hookSpecificOutput"]["hookEventName"], "SessionStart")
        self.assertEqual(said["hookSpecificOutput"]["additionalContext"], said["systemMessage"])
        return said["systemMessage"]

    def test_up_to_date_without_an_optional_package_says_nothing(self):
        self.install(self.installed)
        self.assertEqual(self.warning(), "")

    def test_another_version_is_out_of_date(self):
        self.install({**self.installed, "node_modules/one": {"version": "1.2.2"}})
        self.assertIn(OUTDATED, self.warning())

    def test_a_missing_required_package_is_out_of_date(self):
        del self.installed["node_modules/one/node_modules/two"]
        self.install(self.installed)
        self.assertIn(OUTDATED, self.warning())

    def test_a_package_no_longer_named_says_nothing(self):
        self.install({**self.installed, "node_modules/old": {"version": "1.0.0"}})
        self.assertEqual(self.warning(), "")

    def test_a_missing_folder_is_missing_and_not_out_of_date(self):
        said = self.warning()
        self.assertIn("web/node_modules is missing: run npm ci in web/.", said)
        self.assertNotIn(OUTDATED, said)

    def test_a_lockfile_that_is_missing_or_broken_says_nothing(self):
        (self.root / "web" / "node_modules").mkdir()
        self.assertEqual(self.warning(), "")
        for broken in ["", "{", "[]", '{"packages": {"node_modules/one": null}}']:
            with self.subTest(broken=broken):
                self.write("web/node_modules/.package-lock.json", broken)
                self.assertEqual(self.warning(), "")
        self.install(self.installed)
        (self.root / "web" / "package-lock.json").unlink()
        self.assertEqual(self.warning(), "")

    def test_without_python_it_still_says_what_it_knows(self):
        self.install({})
        (self.root / ".claude" / "skills" / "sker-pr" / "SKILL.md").unlink()
        said = self.warning(path=str(self.root))
        self.assertIn("run ./apmw install.", said)
        self.assertNotIn(OUTDATED, said)


if __name__ == "__main__":
    unittest.main()
