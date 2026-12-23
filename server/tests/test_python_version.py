"""Tests that the Python of server/, dev/ and agent/ stays inside what Python 3.9 reads (CLAUDE.md,
"Code layout"), whatever Python runs the tests.

The parser is asked for the grammar of 3.9, which refuses `match`, `except*`, the `type`
statement, type parameters and t-strings. It does not refuse everything newer: a `with` with
its managers in brackets, and quotes repeated inside an f-string, still pass here and fail
only in the run on Python 3.9 in CI. `X | Y` is grammar that 3.9 reads; in an annotation it
needs `from __future__ import annotations`, which the second test asks for.
"""

from __future__ import annotations

import ast
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FOLDERS = ["server", "dev", "agent"]
OLDEST = (3, 9)


def python_files() -> list[str]:
    found = []
    for folder in FOLDERS:
        for path, folders, files in os.walk(os.path.join(ROOT, folder)):
            folders[:] = [f for f in folders if f != "__pycache__"]
            found.extend(os.path.join(path, name) for name in files if name.endswith(".py"))
    return sorted(found)


def parse(path: str) -> ast.Module:
    with open(path, encoding="utf-8") as file:
        return ast.parse(file.read(), filename=path, feature_version=OLDEST)


def annotations(tree: ast.Module) -> list[ast.expr]:
    """Every annotation in `tree`: of arguments, of return values and of variables."""
    found = []
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            found.append(node.returns)
        elif isinstance(node, (ast.arg, ast.AnnAssign)):
            found.append(node.annotation)
    return [a for a in found if a is not None]


def has_union(annotation: ast.expr) -> bool:
    return any(isinstance(n, ast.BinOp) and isinstance(n.op, ast.BitOr) for n in ast.walk(annotation))


def postpones_annotations(tree: ast.Module) -> bool:
    return any(
        isinstance(node, ast.ImportFrom) and node.module == "__future__" and any(a.name == "annotations" for a in node.names)
        for node in tree.body
    )


class Python39Test(unittest.TestCase):
    def test_finds_the_files(self):
        names = [os.path.relpath(path, ROOT).replace(os.sep, "/") for path in python_files()]
        self.assertIn("server/run.py", names)
        self.assertIn("dev/package.py", names)
        self.assertIn("agent/malzeit-room/room.py", names)

    def test_every_file_is_python_3_9_grammar(self):
        for path in python_files():
            with self.subTest(file=os.path.relpath(path, ROOT)):
                try:
                    parse(path)
                except SyntaxError as error:
                    self.fail("line %s: %s" % (error.lineno, error.msg))

    def test_a_union_in_an_annotation_needs_the_future_import(self):
        for path in python_files():
            with self.subTest(file=os.path.relpath(path, ROOT)):
                try:
                    tree = parse(path)
                except SyntaxError:
                    continue  # the test above reports it
                lines = sorted({a.lineno for a in annotations(tree) if has_union(a)})
                if lines and not postpones_annotations(tree):
                    self.fail("X | Y in an annotation on line %s without 'from __future__ import annotations'" % lines[0])

    def test_the_parser_refuses_newer_grammar(self):
        # Guards the test itself: a Python whose parser ignored feature_version would pass everything.
        with self.assertRaises(SyntaxError):
            ast.parse("match x:\n    case 1:\n        pass\n", feature_version=OLDEST)


if __name__ == "__main__":
    unittest.main()
