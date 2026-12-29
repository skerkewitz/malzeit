"""What the reader of Markdown makes of links in struck-through text and of addresses, and how it gets through long lines. The rest of what
it reads is tested with the shared cases in test_measure.py."""

from __future__ import annotations

import sys
import unittest
from time import perf_counter
from typing import Any

import marks

NEVER_CLOSED = ["*a ", "_a ", "~~a ", "***a ", "*", "*a _b ~~c ", "``x *a ", "`a ``b ```c ", "[a ", "[", "[a](", "[a `` ", "*a _b ~~c [d ", "\\[a *b ", "~~[a](http://x.y)~~ [b ", "(www.1", "(www.a^.", "[a](http:^", "(http://^"]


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


class StruckLinksTest(unittest.TestCase):
    def test_reads_a_link_and_struck_through_text_in_each_other(self):
        both = marks.Span("a", struck=True, link=True)
        for text in ("~~[a](http://x.y)~~", "[~~a~~](http://x.y)"):
            with self.subTest(text=text):
                self.assertEqual(marks.inline(text), [both])
        self.assertEqual(marks.inline("~~*[a](http://x.y)* b~~"), [both._replace(italic=True), marks.Span(" b", struck=True)])

    def test_reads_an_address_written_out_in_struck_through_text(self):
        address = marks.Span("http://x.y/*b*/c", struck=True, link=True)
        self.assertEqual(marks.inline("~~a http://x.y/*b*/c~~"), [marks.Span("a ", struck=True), address])

    def test_reads_no_link_inside_a_link(self):
        self.assertEqual(marks.inline("[~~www.a.b~~](http://x.y)"), [marks.Span("www.a.b", struck=True, link=True)])


class AddressesTest(unittest.TestCase):
    """What the app's reader makes of these was asked of `new URL`, which it uses."""

    REFUSED = (
        "http://", "http:///", "http://u@", "http://:80", "http://x^y", "http://x|y", "http://x%zz", "http://x%2fy", "http://x[", "http://[1", "http://[1]", "http://[::1]x",
        "http://[::1%1]", "http://x:1a", "http://x:65536", "http://x.1", "http://256.1.1.1", "http://1.2.3.4.5", "http://09", "http://0x1g.0x", "http://x\u2100y", "http://\u0301x",
        "http://\u00ad", "http\u017f://x", "mailto:", "mailto:?x", "mailto://x", "mailto://x^y/z", "mailto://u@/z", "ftp://x", "javascript:x", "x", "#1234567",
    )
    TAKEN = (
        "http:x", "http:/x", "http:\\\\\\\\x", "HTTP://X", "http://x.y\\)\\(z", "http://u^p@x", "http://u@v@x", "http://x:", "http://x:00080", "http://x:65535/", "http://x..y",
        "http://x%41", "http://1.2.3", "http://0x7f.1", "http://4294967295", "http://1.2.3.4.", "http://[::1]:80/", "http://[1:2:3:4:5:6:1.2.3.4]", "http://\u00e9.x", "http://%C3%A9",
        "http://x/^|", "http://x?^", "http://x#^", "\\ http://x", "mailto:/", "mailto:a^b", "mailto:///x", "mailto://x/y", "#12345678",
    )

    def test_takes_the_addresses_in_parentheses_that_a_browser_takes(self):
        for address in self.REFUSED:
            with self.subTest(refused=address):
                self.assertNotIn(marks.Span("a", link=True), marks.inline(f"[a]({address})"))
        for address in self.TAKEN:
            with self.subTest(taken=address):
                self.assertEqual(marks.inline(f"[a]({address})"), [marks.Span("a", link=True)])

    def test_takes_the_addresses_written_out_that_a_browser_takes(self):
        for text in ("http://x^y", "http://x.1", "http://x:1a", "www.1", "www.x^", "www.x:1a", "www.%", "www.u@", "www", "www.", "http\u017f://x"):
            with self.subTest(refused=text):
                self.assertEqual(marks.inline(f"{text} `c`")[0], marks.Span(f"{text} "))
        for text in ("http://x.y)(z", "www.x.y", "www.x:80", "www.u^@x", "www.x/^", "www./x", "www.x@1", "http://1", "http://[::1]"):
            with self.subTest(taken=text):
                self.assertEqual(marks.inline(text), [marks.Span(text, link=True)])

    def test_reads_an_address_that_starts_inside_a_refused_one(self):
        for refused, taken in (("www.x^(", "www.y"), ("www.1^(", "www.y:80"), ("www.x:(", "www.y"), ("http://x^(", "www.y")):
            with self.subTest(refused=refused):
                self.assertEqual(marks.inline(refused + taken), [marks.Span(refused), marks.Span(taken, link=True)])
        self.assertEqual(marks.inline("www.x^(www.256"), [marks.Span("www.x^(www.256")])

    def test_ends_an_address_at_the_white_space_of_javascript(self):
        self.assertEqual(marks.inline("www.x\ufeffy"), [marks.Span("www.x", link=True), marks.Span("\ufeffy")])
        self.assertEqual(marks.inline("[a](http://x/\ufeffy)")[0], marks.Span("[a]("))
        self.assertEqual(marks.inline("[a](http://x/\x85y)"), [marks.Span("a", link=True)])


class LongLinesTest(unittest.TestCase):
    def test_reads_marks_that_never_close_in_steps_that_grow_as_the_line_does(self):
        # Eight times the length takes about 8 times the steps; by the square it would be 64 times (issue #517).
        lines = {each: (each * 25 + "`d", each * 200 + "`d") for each in NEVER_CLOSED}
        lines["** and then a "] = ("**" * 25 + "a " * 25, "**" * 200 + "a " * 200)
        for name, (short, long) in lines.items():
            with self.subTest(repeated=name):
                self.assertLess(steps(long) / steps(short), 16)

    def test_reads_many_blanks_in_a_time_that_grows_as_the_line_does(self):
        # Eight times the blanks take at most about 8 times as long; by the square it would be up to 64 times (issue #565).
        # The steps inside a pattern cannot be counted, so the best of many runs of each length counts.
        for line in ("# a%sx", "# a #%sx", "a|b\n-|-\n# a%sx"):
            for blank in " \t":
                with self.subTest(line=line, blank=blank):
                    best = [float("inf")] * 2
                    for _ in range(40):
                        for i, times in enumerate((100, 800)):
                            text = line % (blank * times)
                            started = perf_counter()
                            marks.parse(text)
                            best[i] = min(best[i], perf_counter() - started)
                    self.assertLess(best[1] / best[0], 24)

    def test_leaves_a_long_line_of_marks_that_never_close_as_typed(self):
        text = "*a _b ~~c [d " * 200 + "`e"
        self.assertEqual(marks.inline(text), [marks.Span(text)])


if __name__ == "__main__":
    unittest.main()
