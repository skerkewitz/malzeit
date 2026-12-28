"""The Markdown of a text as far as its size depends on it: which blocks it has, and which letters are bold,
italic or code. The app reads it in web/src/engine/markdown.ts and markdownTable.ts, and testdata/texts/
holds cases that both are tested with.
"""

from __future__ import annotations

import re
from typing import Any, NamedTuple

HEADING = re.compile(r"^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$")
ITEM = re.compile(r"^([ \t]*)([-*+]|\d{1,9}[.)])(?:[ \t]+(.*))?$")
CHECK = re.compile(r"^\[([ xX])\](?:[ \t]+(.*))?$")
FENCE = re.compile(r"^([ \t]*)(`{3,})([^`]*)$")
TAB = 4
ESCAPABLE = set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~")
WRITTEN_ADDRESS = re.compile(r"(?:https?://|www\.)[^\s<>]+", re.IGNORECASE)
ALLOWED = re.compile(r"https?:/*[^\s/?#]+.*|mailto:[^?#]+.*|#[0-9a-f]{8}(?:(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?", re.IGNORECASE)
"""The addresses of links: of the web, of a mailbox, and of an object on the board."""
HYPHENS = re.compile(r"^:?-+:?$")
OTHER_BLOCK = re.compile(r"^ {0,3}(?:>|([-_*])(?:[ \t]*\1){2,}[ \t]*$)")
MAX_DEPTH = 4
"""How deep emphasis inside emphasis is looked for while its end is looked for."""


class Span(NamedTuple):
    text: str
    bold: bool = False
    italic: bool = False
    code: bool = False
    struck: bool = False
    """Struck through: it looks different, and is as wide. So is a link."""
    link: bool = False


class Block(NamedTuple):
    kind: str
    """paragraph, heading, item, code or table."""
    spans: list[Span]
    level: int = 0
    """Of a heading from 1, of a list item from 0."""
    label: str = ""
    """The number of a list item."""
    lines: list[str] = []  # noqa: RUF012 - never changed
    """The lines of code."""
    rows: list[list[list[Span]]] = []  # noqa: RUF012 - never changed
    aligns: list[str] = []  # noqa: RUF012 - never changed


def split_lines(text: str) -> list[str]:
    return re.split(r"\r\n|\r|\n", text)


def formatted(text: str) -> list[Block] | None:
    """The blocks of `text`, or None when it shows the same as typed."""
    blocks = parse(text)
    typed = split_lines(text)
    if len(blocks) == len(typed) and all(
        b.kind == "paragraph" and all(s == Span(s.text) for s in b.spans) and "".join(s.text for s in b.spans) == line for b, line in zip(blocks, typed)
    ):
        return None
    return blocks


def _wide(indent: str) -> int:
    return sum(TAB if c == "\t" else 1 for c in indent)


def _code_line(source: str, indent: int) -> str:
    line = source.expandtabs(TAB)
    return line[min(indent, len(line) - len(line.lstrip(" "))) :]


def _fence_end(lines: list[str], start: int, opening: Any) -> int:
    for at in range(start + 1, len(lines)):
        close = FENCE.match(lines[at])
        if close and not close[3].strip() and len(close[2]) >= len(opening[2]) and _wide(close[1]) <= _wide(opening[1]) + 3:
            return at
    return len(lines)


def parse(text: str) -> list[Block]:
    lines = split_lines(text)
    out: list[Block] = []
    levels: list[int] = []
    at = 0
    while at < len(lines):
        line = lines[at]
        fence = FENCE.match(line)
        if fence:
            end = _fence_end(lines, at, fence)
            out.append(Block("code", [], lines=[_code_line(c, _wide(fence[1])) for c in lines[at + 1 : end]]))
            levels = []
            at = end + 1
            continue
        table = _table(lines, at)
        if table:
            out.append(table[0])
            levels = []
            at = table[1]
            continue
        at += 1
        item = ITEM.match(line)
        if item:
            indent = _wide(item[1])
            while levels and indent < levels[-1]:
                levels.pop()
            if not levels or indent > levels[-1]:
                levels.append(indent)
            rest = item[3] or ""
            check = CHECK.match(rest)
            label = "" if check or not item[2][0].isdigit() else item[2]
            out.append(Block("item", inline(check[2] or "" if check else rest), level=len(levels) - 1, label=label))
            continue
        levels = []
        heading = HEADING.match(line)
        out.append(Block("heading", inline(heading[2] or ""), level=len(heading[1])) if heading else Block("paragraph", inline(line)))
    return out


# --- tables ----------------------------------------------------------------------------------


def _cells(line: str) -> list[str]:
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    cells = re.split(r"(?<!\\)\|", line)
    if len(cells) > 1 and cells[-1] == "":
        cells.pop()
    return [c.strip().replace("\\|", "|") for c in cells]


def _table(lines: list[str], at: int) -> tuple[Block, int] | None:
    """The table whose header is the line `at`, and the line after it."""

    def starts(line: str) -> bool:
        return bool(HEADING.match(line) or ITEM.match(line))

    def goes_on(line: str) -> bool:
        return bool(line.strip()) and not OTHER_BLOCK.match(line) and not starts(line) and not FENCE.match(line)

    if at + 1 >= len(lines) or not goes_on(lines[at]) or starts(lines[at + 1]) or not re.search(r"[|:]", lines[at + 1]):
        return None
    below = _cells(lines[at + 1])
    if not all(map(HYPHENS.match, below)) or len(_cells(lines[at])) != len(below):
        return None
    aligns = [("center" if c.startswith(":") else "right") if c.endswith(":") else "left" for c in below]
    end = at + 2
    while end < len(lines) and goes_on(lines[end]):
        end += 1
    rows = [[inline(c) for c in _cells(line)[: len(aligns)]] for line in [lines[at], *lines[at + 2 : end]]]
    return Block("table", [], rows=rows, aligns=aligns), end


# --- marks inside a line ----------------------------------------------------------------------


def inline(text: str) -> list[Span]:
    """The spans of a line. A mark without its partner stays as typed."""
    if not re.search(r"[\\`*_~\[]|https?://|www\.", text, re.IGNORECASE):
        return [Span(text)] if text else []
    out: list[Span] = []
    for span in _Line(text).spans(0, len(text), Span("")):
        if out and out[-1]._replace(text="") == span._replace(text=""):
            out[-1] = span._replace(text=out[-1].text + span.text)
        else:
            out.append(span)
    return out


class _Line:
    """A line, with what is already known of it. Marks that never close are searched for up to the end of the line, so
    each answer is kept for every place the search came past: the next search stops at the first of them, and the time
    grows as the line does (issue #517). The app does the same.
    """

    def __init__(self, text: str):
        self.text = text
        self.runs = [0] * len(text)
        """Where the run of equal characters that each place is in ends."""
        self.closing: dict[int, int] = {}
        """For a backtick, where the run of as many backticks as from there starts that closes it."""
        self.found: dict[tuple[int, int, int], Any] = {}
        """The emphasis found, by its start, the end and the depth."""
        self.closers: dict[tuple[str, int, int], dict[int, int | None]] = {}
        """The closers found, by the marks, the end and the depth, then by the place where the search went on after a mark."""
        self.partners: dict[int, tuple[int, list[int | None], list[int | None]]] = {}
        """By the end: the first place looked at, and from there on the closing brackets and parentheses."""
        nearest: dict[int, int] = {}
        for i in range(len(text) - 1, -1, -1):
            self.runs[i] = self.runs[i + 1] if text[i] == text[i + 1 : i + 2] else i + 1
            if text[i] == "`":
                run = self.runs[i] - i
                if run in nearest:
                    self.closing[i] = nearest[run]
                if i == 0 or text[i - 1] != "`":
                    nearest[run] = i

    def spans(self, start: int, end: int, style: Span) -> list[Span]:
        text, out, plain, i = self.text, [], "", start

        def flush() -> None:
            nonlocal plain
            if plain:
                out.append(style._replace(text=plain))
            plain = ""

        while i < end:
            c = text[i]
            if c == "\\" and i + 1 < end and text[i + 1] in ESCAPABLE:
                plain += text[i + 1]
                i += 2
                continue
            if c == "`":
                code = self.code(i, end)
                if code:
                    flush()
                    if code[0]:
                        out.append(style._replace(text=code[0], code=True))
                    i = code[1]
                else:
                    run = self.run(i, end)
                    plain += text[i : i + run]
                    i += run
                continue
            link = self.link(i, end) if c == "[" and not style.link else None
            if link:
                flush()
                out += self.spans(link[0], link[1], style._replace(link=True))
                i = link[2]
                continue
            if c in "hHwW" and not style.link and (i == start or text[i - 1].isspace() or text[i - 1] in "([{<\"'*_~"):
                to = self.written(i, end)
                if to:
                    flush()
                    out.append(style._replace(text=text[i:to], link=True))
                    i = to
                    continue
            match = self.emphasis(i, end, 0) if c in "*_~" else None
            if match:
                flush()
                marks, first, last, after = match
                inner = style._replace(struck=True) if marks == "~~" else style._replace(bold=style.bold or len(marks) > 1, italic=style.italic or len(marks) != 2)
                out += self.spans(first, last, inner)
                i = after
                continue
            plain += c
            i += 1
        flush()
        return out

    def run(self, i: int, end: int) -> int:
        return min(self.runs[i], end) - i

    def code(self, i: int, end: int) -> tuple[str, int] | None:
        close = self.closing.get(i, end)
        if close >= end:
            return None
        inner = self.text[self.runs[i] : close]
        if len(inner) > 2 and inner[0] == inner[-1] == " " and inner.strip():
            inner = inner[1:-1]
        return inner, self.runs[close]

    def after_backticks(self, i: int, end: int) -> int:
        """Where the text goes on after the backticks at `i`: after the code they open, or after them."""
        close = self.closing.get(i, end)
        return self.runs[close if close < end else i]

    def link(self, i: int, end: int) -> tuple[int, int, int] | None:
        """Where the text of the link that opens at `i` starts and ends, and what comes after the link."""
        if end not in self.partners:
            # A line is read from the left, so the first bracket asked for comes before all others up to this end.
            self.partners[end] = i, self.partners_in("[", i, end), self.partners_in("(", i, end)
        first, brackets, parens = self.partners[end]
        j = brackets[i + 1 - first]
        if j is None or j == i + 1 or self.text[j + 1 : j + 2] != "(" or j + 2 >= end:
            return None
        k = parens[j + 2 - first]
        if k is None or not ALLOWED.fullmatch(re.sub(r"\\(.)", r"\1", self.text[j + 2 : k])):
            return None
        return i + 1, j, k + 1

    def partners_in(self, opening: str, first: int, end: int) -> list[int | None]:
        """For each place from `first` to `end`, where the first bracket is that closes an `opening` right before that
        place. Read from the right, so that what comes after a place is known when it is reached."""
        text, closing = self.text, "]" if opening == "[" else ")"
        # Two places more than the text has, for what a backslash at its end skips.
        at: list[int | None] = [None] * (end - first + 2)
        for k in range(end - 1, first - 1, -1):
            c, after = text[k], k + 1
            if c == closing:
                at[k - first] = k
                continue
            if c == opening:
                inner = at[after - first]
                if inner is None:
                    continue
                after = inner + 1
            elif c == "\\":
                after = k + 2
            elif c == "`" and opening == "[":
                after = self.after_backticks(k, end)
            elif opening == "(" and c.isspace():
                continue
            at[k - first] = at[after - first]
        return at

    def written(self, i: int, end: int) -> int | None:
        """The end of the web address written out from `i`."""
        match = WRITTEN_ADDRESS.match(self.text, i, end)
        if not match:
            return None
        address = match[0]
        while address[-1:] in tuple(".,:;!?'\"*_~") or (address.endswith(")") and address.count("(") < address.count(")")):
            address = address[:-1]
        least = 4 if address.lower().startswith("www.") else address.find("//") + 2
        return i + len(address) if len(address) > least else None

    def emphasis(self, i: int, end: int, depth: int) -> tuple[str, int, int, int] | None:
        """The marks that open at `i`, where the text between them starts and ends, and what comes after."""
        key = (i, end, depth)
        if key not in self.found:
            self.found[key] = self.find(i, end, depth)
        return self.found[key]

    def find(self, i: int, end: int, depth: int) -> tuple[str, int, int, int] | None:
        c, run = self.text[i], self.run(i, end)
        if c == "~":
            tries = [2] if run == 2 else []
        else:
            tries = [3, 1, 2] if run >= 3 else [run]
        for length in tries:
            first = i + length
            if first >= end or self.text[first].isspace() or (c == "_" and i > 0 and self.text[i - 1].isalnum()):
                continue
            last = self.closer(first, c * length, end, depth)
            if last is not None and last != first:
                return c * length, first, last, last + length
        return None

    def closer(self, start: int, marks: str, end: int, depth: int) -> int | None:
        text, k = self.text, start
        known = self.closers.setdefault((marks, end, depth), {})
        # Where this search goes on after marks it comes past: a later one that gets to such a place ends as this one does.
        passed: list[int] = []
        found = None
        while k < end:
            here = text[k]
            if here == "\\":
                k += 2
                continue
            if here == "`":
                k = self.after_backticks(k, end)
                continue
            if here not in "*_~":
                k += 1
                continue
            run = self.run(k, end)
            after = k + run
            closes = k > start and not text[k - 1].isspace() and (here != "_" or after >= end or not text[after].isalnum())
            if here == marks[0] and run >= len(marks) and closes:
                found = k
                break
            inner = self.emphasis(k, end, depth + 1) if depth < MAX_DEPTH else None
            k = inner[3] if inner else after
            if k in known:
                found = known[k]
                break
            passed.append(k)
        known.update(dict.fromkeys(passed, found))
        return found
