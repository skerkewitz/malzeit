"""The Markdown of a text as far as its size depends on it: which blocks it has, and which letters are bold,
italic or code. The app reads it in web/src/engine/markdown.ts and markdownTable.ts, and testdata/texts/
holds cases that both are tested with.
"""

from __future__ import annotations

import re
from itertools import accumulate
from typing import Any, NamedTuple

from addresses import CONTROL_OR_SPACE, LAST_NUMBER, WEB_HOST_END, WEB_SLASHES, allowed, port_fits, web_authority, web_host

HEADING = re.compile(r"^ {0,3}(#{1,6})(?:[ \t]+(?![ \t])([^\r\n\u2028\u2029]*?))?(?:(?<![ \t])[ \t]+#+)?(?:(?<![ \t])[ \t]+)?$")
ITEM = re.compile(r"^([ \t]*)([-*+]|[0-9]{1,9}[.)])(?:[ \t]+(?![ \t])([^\r\n\u2028\u2029]*))?$")
"""A run of blanks is only matched from its first one, here and in HEADING, or a long run would be tried again from each of its
blanks (issue #565). The app's `.` stops at the two line separators too, and its `\\d` takes no digits but 0 to 9."""
CHECK = re.compile(r"^\[([ xX])\](?:[ \t]+(.*))?$")
FENCE = re.compile(r"^([ \t]*)(`{3,})([^`]*)$")
TAB = 4
ESCAPABLE = set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~")
SPACES = "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
"""The white space of JavaScript, which is not quite Python's: it ends an address, and marks beside it stay as typed."""
WRITTEN_START = re.compile(r"https?://|www\.", re.IGNORECASE | re.ASCII)
WRITTEN_END = re.compile(f"[{SPACES}<>]")
ADDRESS_HEAD = re.compile(r"[\x00-\x20\\A-Za-z]*:[/\\\t]*(?:\\.|[^/?#\\])*[/?#\\]?")
"""An address in parentheses as far as it decides whether it is allowed: up to what comes after its host."""
WEB_OPENING = re.compile(r"[\x00-\x20\\hpst]*:[/\\\t]*", re.IGNORECASE | re.ASCII)
"""How an address of the web may start as typed: the letters of its scheme, with backslashes and tabs between them."""
TYPED_HOST_END = re.compile(r"[/?#]|\\[/?#\\\u2028\u2029]")
BRACKET_OPENING = re.compile(r"[\\\t]*\[?")
"""How a host may start as typed: with the bracket of an IPv6 address, escaped or behind escaped tabs, which a browser drops."""
NEVER_IN_HOST = re.compile(r"[\[^|<>]")
"""Signs that no host has, but for the bracket that an IPv6 address starts with."""
NEVER_IN_IP6 = re.compile(r"[\[^|<>()]")
"""The same for what follows that bracket."""
LONGEST_ON_BOARD = 74
"""The longest address of an object on the board as typed, with a backslash before each character."""
COLON = re.compile(":")
TRAILING = ".,:;!?'\"*_~"
"""Punctuation that ends a sentence rather than an address written out."""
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
        if close and not close[3].strip(SPACES) and len(close[2]) >= len(opening[2]) and _wide(close[1]) <= _wide(opening[1]) + 3:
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
    line = line.strip(SPACES)
    if line.startswith("|"):
        line = line[1:]
    cells = re.split(r"(?<!\\)\|", line)
    if len(cells) > 1 and cells[-1] == "":
        cells.pop()
    return [c.strip(SPACES).replace("\\|", "|") for c in cells]


def _table(lines: list[str], at: int) -> tuple[Block, int] | None:
    """The table whose header is the line `at`, and the line after it."""

    def starts(line: str) -> bool:
        return bool(HEADING.match(line) or ITEM.match(line))

    def goes_on(line: str) -> bool:
        return bool(line.strip(SPACES)) and not OTHER_BLOCK.match(line) and not starts(line) and not FENCE.match(line)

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
        self.ahead: dict[re.Pattern[str], tuple[int, int]] = {}
        """Of each pattern of `next`, the place last asked from and the first match after it."""
        self.unopened: list[int] = []
        """For each place, how many more parentheses close than open before it."""
        self.tails: dict[int, tuple[int, list[int]]] = {}
        """By the end of what has no spaces: where the punctuation that ends it starts, and the closing parentheses in it."""
        self.www: dict[tuple[int, bool], tuple[int, bool, int]] = {}
        """What `www_hosts` gives, by where the host ends and whether the address ends there too."""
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
            if c in "hHwW" and not style.link and (i == start or text[i - 1] in SPACES or text[i - 1] in "([{<\"'*_~"):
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
        if len(inner) > 2 and inner[0] == inner[-1] == " " and inner.strip(SPACES):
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
        if k is None:
            return None
        address = self.address_head(j + 2, k)
        if address is None or not allowed(re.sub("\\\\([^\n\r\u2028\u2029])", r"\1", address)):
            return None
        return i + 1, j, k + 1

    def address_head(self, i: int, end: int) -> str | None:
        """As much of the address from `i` to `end` as decides whether it is allowed, or None when a sign that no host has
        shows at once that it is refused. Of one of the web that is the scheme and what follows the last @ before the end
        of the host: links opened inside the addresses of others would otherwise each be read up to the end."""
        opening = WEB_OPENING.match(self.text, i, end)
        if not opening:
            head = ADDRESS_HEAD.match(self.text, i, end)
            return head[0] if head else self.text[i : min(end, i + 1 + LONGEST_ON_BOARD)]
        host_end = min(self.next(TYPED_HOST_END, opening.end()), end)
        host = max(opening.end(), self.text.rfind("@", opening.end(), host_end) + 1)
        start = BRACKET_OPENING.match(self.text, host).end()  # type: ignore[union-attr]
        if self.next(NEVER_IN_IP6 if self.text[start - 1] == "[" else NEVER_IN_HOST, start) < host_end:
            return None
        return f"{opening[0]}@{self.text[host : min(host_end + 2, end)]}"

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
            elif opening == "(" and c in SPACES:
                continue
            at[k - first] = at[after - first]
        return at

    def written(self, i: int, end: int) -> int | None:
        """The end of the web address written out from `i`."""
        opening = WRITTEN_START.match(self.text, i, end)
        if not opening:
            return None
        start, (to, bracket) = opening.end(), self.written_end(i, end)
        if to <= start:
            return None
        web = opening[0][-1] == "/"
        if web:
            start = WEB_SLASHES.match(self.text, start, to).end()  # type: ignore[union-attr]
        host_end = min(self.next(WEB_HOST_END, start), to)
        last = host_end == to
        if last and bracket < to:
            # Nested parentheses give each address an end of its own. What follows the first one that closes is only
            # punctuation, of which nothing but a colon counts for the host.
            if self.next(COLON, bracket) < to:
                return None
            host_end = bracket
        if web:
            authority = self.text[start:host_end]
            return to if web_authority(authority.rstrip(CONTROL_OR_SPACE) if last else authority) else None
        if (host_end, last) not in self.www:
            self.www[host_end, last] = self.www_hosts(start, host_end, last)
        at, named, least = self.www[host_end, last]
        return to if (named if start <= at else start >= least) else None

    def next(self, pattern: re.Pattern[str], i: int) -> int:
        """Where `pattern` first matches from `i` on, or the end of the line."""
        since, found = self.ahead.get(pattern, (0, -1))
        if not since <= i <= found:
            match = pattern.search(self.text, i)
            found = match.start() if match else len(self.text)
            self.ahead[pattern] = i, found
        return found

    def written_end(self, i: int, end: int) -> tuple[int, int]:
        """Where the address written out from `i` ends: before the next space, without the punctuation that ends a
        sentence after it and without a closing parenthesis it does not open. Also gives the place after the first
        parenthesis that closes in the punctuation before that end, or the end when there is none."""
        text, stop = self.text, min(self.next(WRITTEN_END, i), end)
        if stop not in self.tails:
            first, closing = stop, []
            while first > i and text[first - 1] in TRAILING + ")":
                first -= 1
                if text[first] == ")":
                    closing.append(first)
            self.tails[stop] = first, closing
        first, closing = self.tails[stop]
        if not closing:
            return first, first
        if not self.unopened:
            self.unopened = list(accumulate(((c == ")") - (c == "(") for c in text), initial=0))
        dropped = max(0, self.unopened[stop] - self.unopened[i])
        return (closing[dropped] + 1, closing[-1] + 1) if dropped < len(closing) else (first, first)

    def www_hosts(self, start: int, end: int, last: bool) -> tuple[int, bool, int]:
        """Which addresses with `www.` before a place from `start` on name a host that ends at `end`; `last` when the
        address ends there too. All of them end in the same labels, so these are read once. Gives the last @, whether
        what follows it is a host, which decides for the places before it, and the first place after it that is good."""
        text = self.text
        if last:
            end = start + len(text[start:end].rstrip(CONTROL_OR_SPACE))
        at = text.rfind("@", start, end)
        named = at >= 0 and web_authority(text[at + 1 : end])
        least = max(start, at + 1)
        colon = text.rfind(":", least, end)
        if colon >= 0:
            if port_fits(text[colon + 1 : end]):
                end = colon
            else:
                least = colon + 1
        # A host that ends in a number is an IPv4 address or none, and none of those starts with `www.`.
        dot = text.rfind(".", least, end - 1)
        if LAST_NUMBER.search(web_host(text[max(dot + 1, least) : end]) or ""):
            return at, named, end + 1
        while end > least:
            dot = max(text.rfind(".", least, end), least - 1)
            if web_host(text[dot + 1 : end]) is None:
                return at, named, end + 1
            end = dot
        return at, named, least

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
            if first >= end or self.text[first] in SPACES or (c == "_" and i > 0 and self.text[i - 1].isalnum()):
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
            closes = k > start and text[k - 1] not in SPACES and (here != "_" or after >= end or not text[after].isalnum())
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
