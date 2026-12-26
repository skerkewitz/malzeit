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
    other: bool = False
    """Struck through or a link: it looks different, and is as wide."""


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
    def __init__(self, text: str):
        self.text = text
        self.found: dict[tuple[int, int, int], Any] = {}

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
            link = self.link(i, end) if c == "[" and not style.other else None
            if link:
                flush()
                out += self.spans(link[0], link[1], style._replace(other=True))
                i = link[2]
                continue
            if c in "hHwW" and not style.other and (i == start or text[i - 1].isspace() or text[i - 1] in "([{<\"'*_~"):
                to = self.written(i, end)
                if to:
                    flush()
                    out.append(style._replace(text=text[i:to], other=True))
                    i = to
                    continue
            match = self.emphasis(i, end, 0) if c in "*_~" else None
            if match:
                flush()
                marks, first, last, after = match
                inner = style._replace(other=True) if marks == "~~" else style._replace(bold=style.bold or len(marks) > 1, italic=style.italic or len(marks) != 2)
                out += self.spans(first, last, inner)
                i = after
                continue
            plain += c
            i += 1
        flush()
        return out

    def run(self, i: int, end: int) -> int:
        j = i
        while j < end and self.text[j] == self.text[i]:
            j += 1
        return j - i

    def code(self, i: int, end: int) -> tuple[str, int] | None:
        run = self.run(i, end)
        j = i + run
        while j < end:
            if self.text[j] != "`":
                j += 1
                continue
            closing = self.run(j, end)
            if closing == run:
                inner = self.text[i + run : j]
                if len(inner) > 2 and inner[0] == inner[-1] == " " and inner.strip():
                    inner = inner[1:-1]
                return inner, j + closing
            j += closing
        return None

    def link(self, i: int, end: int) -> tuple[int, int, int] | None:
        """Where the text of the link that opens at `i` starts and ends, and what comes after the link."""
        text, depth, j = self.text, 0, i + 1
        while j < end:
            c = text[j]
            if c == "\\":
                j += 1
            elif c == "`":
                code = self.code(j, end)
                j = (code[1] if code else j + self.run(j, end)) - 1
            elif c == "[":
                depth += 1
            elif c == "]":
                if depth == 0:
                    break
                depth -= 1
            j += 1
        if j >= end or j == i + 1 or text[j + 1 : j + 2] != "(":
            return None
        parens, k = 0, j + 2
        while k < end:
            c = text[k]
            if c.isspace():
                return None
            if c == "\\":
                k += 1
            elif c == "(":
                parens += 1
            elif c == ")":
                if parens == 0:
                    break
                parens -= 1
            k += 1
        if k >= end or not ALLOWED.fullmatch(re.sub(r"\\(.)", r"\1", text[j + 2 : k])):
            return None
        return i + 1, j, k + 1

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
        while k < end:
            here = text[k]
            if here == "\\":
                k += 2
                continue
            if here == "`":
                code = self.code(k, end)
                k = code[1] if code else k + self.run(k, end)
                continue
            if here not in "*_~":
                k += 1
                continue
            run = self.run(k, end)
            after = k + run
            closes = k > start and not text[k - 1].isspace() and (here != "_" or after >= end or not text[after].isalnum())
            if here == marks[0] and run >= len(marks) and closes:
                return k
            inner = self.emphasis(k, end, depth + 1) if depth < MAX_DEPTH else None
            k = inner[3] if inner else after
        return None
