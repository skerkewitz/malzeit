"""How the reader of Markdown gets through long lines. What it reads is tested with the shared cases in test_measure.py."""

from __future__ import annotations

import sys
import unittest
from typing import Any

import marks

NEVER_CLOSED = ["*a ", "_a ", "~~a ", "***a ", "*", "*a _b ~~c ", "``x *a ", "`a ``b ```c ", "[a ", "[", "[a](", "[a `` ", "*a _b ~~c [d ", "\\[a *b "]


def steps(text: str) -> int:
    """How many lines of marks.py run while `text` is read: the same number on every machine."""
    count = 0

    def trace(frame: Any, event: str, _arg: Any) -> Any:
        nonlocal count
        if frame.f_code.co_filename != marks.__file__:
            return None
        count += event == "line"
        return trace

    before = sys.gettrace()
    sys.settrace(trace)
    try:
        marks.inline(text)
    finally:
        sys.settrace(before)
    return count


class LongLinesTest(unittest.TestCase):
    def test_reads_marks_that_never_close_in_steps_that_grow_as_the_line_does(self):
        # Eight times the length takes about 8 times the steps; by the square it would be 64 times (issue #517).
        lines = {each: (each * 25 + "`d", each * 200 + "`d") for each in NEVER_CLOSED}
        lines["** and then a "] = ("**" * 25 + "a " * 25, "**" * 200 + "a " * 200)
        for name, (short, long) in lines.items():
            with self.subTest(repeated=name):
                self.assertLess(steps(long) / steps(short), 16)

    def test_leaves_a_long_line_of_marks_that_never_close_as_typed(self):
        text = "*a _b ~~c [d " * 200 + "`e"
        self.assertEqual(marks.inline(text), [marks.Span(text)])


if __name__ == "__main__":
    unittest.main()
