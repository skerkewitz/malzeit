"""Tests for dev/check_licences.py, which compares the packages in the build with the licence
files of the release zip."""

from __future__ import annotations

import importlib.util
import json
import os
import tempfile
import unittest
from pathlib import Path

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load():
    spec = importlib.util.spec_from_file_location("check_licences", os.path.join(ROOT, "dev", "check_licences.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CheckLicencesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.check = load()

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for name in self.check.LICENCES:
            (self.root / name).write_text("malzeit's own\n", encoding="utf-8")

    def install(self, name: str, licence: str | None, file: str = "LICENSE") -> str:
        folder = self.root / "web" / "node_modules" / name
        folder.mkdir(parents=True)
        about = {"name": name, "version": "1.2.3", "license": "MIT"}
        (folder / "package.json").write_text(json.dumps(about), encoding="utf-8")
        if licence is not None:
            (folder / file).write_text(licence, encoding="utf-8")
        return "node_modules/" + name

    def problems(self, *packages: str) -> list[str]:
        return self.check.problems(list(packages), self.root / "web", self.root)

    def carry(self, text: str) -> None:
        (self.root / "LICENSE-packages").write_text(text, encoding="utf-8")

    def test_a_text_that_is_there_passes_with_other_line_breaks(self):
        self.carry("one\n---\nCopyright One,\nfree for all\n\ntwo\n---\nCopyright Two\n")
        one = self.install("one", "Copyright One, free\nfor all\n")
        two = self.install("@scope/two", "Copyright Two", "license.md")
        self.assertEqual(self.problems(one, two), [])

    def test_a_missing_text_names_the_package_and_what_to_do(self):
        found = self.problems(self.install("@scope/two", "Copyright Two"))
        self.assertEqual(len(found), 1)
        for part in ["@scope/two 1.2.3", "web/node_modules/@scope/two/LICENSE", "to LICENSE-packages"]:
            self.assertIn(part, found[0])

    def test_a_licence_that_changed_with_an_update_is_missing(self):
        self.carry("Copyright 2025 One")
        self.assertEqual(len(self.problems(self.install("one", "Copyright 2026 One"))), 1)

    def test_a_package_without_a_licence_file_is_named(self):
        found = self.problems(self.install("bare", None))
        self.assertIn("bare 1.2.3", found[0])
        self.assertIn("MIT", found[0])

    def test_a_module_of_no_known_package_is_named(self):
        self.assertIn("virtual:thing", self.problems("virtual:thing")[0])

    def test_a_licence_file_of_the_zip_that_is_gone_is_named(self):
        (self.root / "LICENSE-mermaid").unlink()
        self.assertIn("LICENSE-mermaid", self.problems()[0])


if __name__ == "__main__":
    unittest.main()
