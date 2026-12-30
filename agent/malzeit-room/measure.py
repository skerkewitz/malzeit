"""How large a text is on the board, estimated (ADR-6J145SFH). Only a browser has the fonts; widths.json holds how wide
their characters are, written by dev/measure_fonts.py. How lines break is as in the app, in
web/src/engine/textLayout.ts and richText.ts, and testdata/texts/ holds cases that both are tested with.

Sizes are counted in font sizes here until the end, so that a text that shrinks is measured once.
"""

from __future__ import annotations

import json
import math
import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any, Iterable, NamedTuple

from marks import Block, Span, formatted, parse, split_lines

LINE_HEIGHT = 1.25
MIN_FONT, ROUNDS = 1.0, 10
"""The floor of the search for the size at which a text fits, and its steps."""
HEADING_SCALE = (1.6, 1.35, 1.15, 1, 1, 1)
LEVEL_INDENT = MARKER_ROOM = 1.2
CODE_SCALE, CODE_PADDING, CODE_GAP, CODE_HANG, MAX_HANG = 0.85, 0.4, 0.2, 1.2, 0.5
TABLE_GAP, PAD_X, PAD_Y, WORD = 0.25, 0.4, 0.15, 10
UNKNOWN = 0.6
"""The width of a character that no font of malzeit has."""
IN_WORD = re.compile(r"(?<=[-–—…?])(?=[^\W\d_]|[(\[{])|(?<=.[-–—…?])(?=\d)|(?<=.)(?=—)")
"""Where a line of a text object can also break inside a word."""
JOINED = re.compile("[\u0600-\u077f\u07c0-\u07ff\u0840-\u08ff\u1800-\u18af\ua840-\ua87f\ufb50-\ufdff\ufe70-\ufefc\U00010d00-\U00010d3f\U0001e900-\U0001e95f]")
"""The letters of scripts that join them: a text with one has no room between its letters (web/src/engine/text.ts)."""

_HELD = json.loads((Path(__file__).resolve().parent / "widths.json").read_text(encoding="utf-8"))
WEIGHTS: dict[str, dict[str, float]] = _HELD.pop("weights")
"""How far a weight of a font is on the way from its regular widths to its bold ones."""


def _read_widths() -> dict[str, dict[str, Any]]:

    def by_character(table: Any) -> Any:
        return table / 1000 if isinstance(table, int) else {c: int(width) / 1000 for width, chars in table.items() for c in chars}

    return {font: {style: by_character(table) for style, table in styles.items()} for font, styles in _HELD.items()}


WIDTHS = _read_widths()


class Face(NamedTuple):
    """How a piece of text is set. The system's font, that of older objects, counts as Sans."""

    font: str = "sans"
    bold: bool = False
    italic: bool = False
    weight: str | None = None
    """`medium` or `semibold`; what is bold stays bold."""
    spacing: float = 0.0
    """The room between letters, in font sizes; code has none."""


@lru_cache(maxsize=20000)
def _character(char: str, face: Face) -> float:
    if unicodedata.category(char) in ("Mn", "Me", "Cf"):
        return 0.0
    if face.weight and not face.bold:
        regular, bold = _character(char, Face(face.font, False, face.italic)), _character(char, Face(face.font, True, face.italic))
        return regular + WEIGHTS[_font_of(char, face)][face.weight] * (bold - regular)
    style = ("bold-italic" if face.italic else "bold") if face.bold else "italic" if face.italic else "regular"
    plain = unicodedata.normalize("NFD", char)[0]
    # What a font does not have comes from Sans, as in the browser.
    for table in (WIDTHS.get(face.font, WIDTHS["sans"])[style], WIDTHS["sans"][style]):
        if isinstance(table, float):
            if char < "\u2000" or char in WIDTHS["sans"][style]:
                return table
            continue
        if char in table or plain in table:
            return table.get(char, table.get(plain, 0.0))
    return 1.0 if unicodedata.east_asian_width(char) in "WF" else UNKNOWN


def _font_of(char: str, face: Face) -> str:
    """The font `char` comes from: that of `face`, or Sans for what it does not have."""
    table = WIDTHS.get(face.font, WIDTHS["sans"])["regular"]
    own = isinstance(table, float) or char in table or unicodedata.normalize("NFD", char)[0] in table
    return face.font if own and face.font in WIDTHS else "sans"


def _advance(char: str, face: Face) -> float:
    """How far on the next letter starts."""
    own = _character(char, face)
    return own + face.spacing if own else own


@lru_cache(maxsize=50000)
def _way(text: str, face: Face) -> float:
    """How wide `text` is with the room after its last letter, in font sizes."""
    return sum(_advance(c, face) for c in text)


def width(text: str, face: Face) -> float:
    """How wide `text` is on one line, in font sizes."""
    way = _way(text, face)
    return way - face.spacing if way else 0.0


class Line(NamedTuple):
    """One line on the screen: its place from the top left of the area, and its size."""

    x: float
    top: float
    w: float
    h: float


class Laid(NamedTuple):
    size: float
    """The size of the text, or of body text when it is formatted."""
    w: float
    h: float
    lines: list[Line]
    tight: bool = False
    """Whether a table breaks words."""


def _scaled(laid: Laid, size: float) -> Laid:
    return Laid(size, laid.w * size, laid.h * size, [Line(*(v * size for v in line)) for line in laid.lines], laid.tight)


def _shift(align: str, room: float, w: float) -> float:
    """How far from the left a line lies that is `w` wide in an area `room` wide."""
    return 0 if align == "left" else (room - w) * (0.5 if align == "center" else 1)


# --- text as typed ---------------------------------------------------------------------------


def _wrap(text: str, room: float, face: Face, in_words: bool, hang: bool) -> list[float]:
    """The widths of the lines `text` breaks into where `room` is the width of the area. With `hang` the blanks at which a
    line wraps do not count."""
    out: list[float] = []
    blank = _way(" ", face)

    def alone(way: float) -> float:
        """The width of a line that is `way` long with the room after its last letter."""
        return way - face.spacing if way else 0.0

    for paragraph in split_lines(text):
        if room == math.inf:
            out.append(width(paragraph, face))
            continue
        used, inked, started = 0.0, 0.0, False
        for word in paragraph.split(" "):
            for n, part in enumerate(IN_WORD.split(word) if in_words else [word]):
                w = _way(part, face)
                joint = 0 if n else blank
                if started and alone(used + joint + w) <= room:
                    used += joint + w
                    inked = used if part else inked
                    continue
                if started:
                    out.append(alone(inked if hang else used))
                started, used = True, w
                rest = part
                while alone(used) > room and len(rest) > 1:
                    # A word longer than a line breaks between characters.
                    at, before = 1, _way(rest[0], face)
                    while at < len(rest) - 1 and alone(before + _advance(rest[at], face)) <= room:
                        before += _advance(rest[at], face)
                        at += 1
                    out.append(alone(before))
                    rest, used = rest[at:], used - before
                inked = used
        out.append(alone(used))
    return out


def _typed(text: str, room: float, face: Face, align: str, in_words: bool) -> Laid:
    widths = _wrap(text, room, face, in_words, hang=align == "right")
    lines = [Line(_shift(align, room, w), n * LINE_HEIGHT, w, LINE_HEIGHT) for n, w in enumerate(widths)]
    return Laid(1, max(widths), len(widths) * LINE_HEIGHT, lines)


# --- formatted text --------------------------------------------------------------------------


@lru_cache(maxsize=20000)
def _words(spans: tuple[Span, ...], base: Face, bold: bool, in_words: bool) -> list[Any]:
    """The words of `spans`, each as its pieces, its width and the room after its last letter, which the width holds; the
    blanks between them have None for the pieces."""
    words: list[Any] = []
    word: list[Any] = []

    def close() -> None:
        nonlocal word
        if word:
            words.append((word, sum(p[2] for p in word), word[-1][1].spacing))
        word = []

    for span in spans:
        face = base._replace(font="mono" if span.code else base.font, bold=bold or span.bold, italic=span.italic, spacing=0.0 if span.code else base.spacing)
        for part in re.split(r"( +)", span.text):
            if part.startswith(" "):
                close()
                words.append((None, _way(part, face), face.spacing))
            elif part:
                for n, piece in enumerate(IN_WORD.split(part) if in_words else [part]):
                    if n:
                        close()
                    word.append((piece, face, _way(piece, face)))
    close()
    return words


def _pieces(spans: Iterable[Span], full: float, face: Face, bold: bool = False, hang: float = 0, in_words: bool = False) -> list[float]:
    """The widths of the lines `spans` break into; the lines after the first have `hang` less room."""
    lines: list[float] = []
    room, used, blanks, words, empty = full, 0.0, 0.0, False, True
    # The room after the last letter of the line, and after that of its last word.
    after = after_word = 0.0
    for word, w, behind in _words(tuple(spans), face, bold, in_words):
        if word is None:
            if not empty or not lines:
                used, blanks, empty, after = used + w, blanks + w, False, behind
            continue
        if words and used + w - behind > room:
            lines.append(used - blanks - after_word)
            room, used, blanks, words, empty = full - hang, 0.0, 0.0, False, True
        if w - behind <= room - used:
            used, blanks, words, empty = used + w, 0.0, True, False
            after = after_word = behind
            continue
        for text, own, _ in word:
            for char in text:
                c = _advance(char, own)
                if used + c - own.spacing > room and not empty:
                    lines.append(used - after)
                    room, used = full - hang, 0.0
                used, blanks, words, empty = used + c, 0.0, True, False
                after = after_word = own.spacing
    lines.append(used - after if not empty else used)
    return lines


def _columns(natural: list[float], least: list[float], room: float) -> tuple[list[float], bool]:
    """The widths of a table's columns, and whether they are too narrow for their words."""
    if sum(natural) <= room:
        return natural, False
    if sum(least) > room:
        return [max(0, w * room / sum(least)) for w in least], True
    held: set[int] = set()
    while True:
        free = [i for i in range(len(natural)) if i not in held]
        share = (room - sum(least[i] for i in held)) / sum(natural[i] for i in free)
        below = [i for i in free if natural[i] * share < least[i]]
        if not below:
            return [least[i] if i in held else w * share for i, w in enumerate(natural)], False
        held.update(below)


def _table(block: Block, room: float, face: Face) -> Laid:
    natural, least = [0.0] * len(block.aligns), [0.0] * len(block.aligns)
    for r, row in enumerate(block.rows):
        for c, spans in enumerate(row):
            natural[c] = max(natural[c], _pieces(spans, math.inf, face, r == 0)[0])
            longest = max((w - behind for word, w, behind in _words(tuple(spans), face, r == 0, False) if word), default=0.0)
            least[c] = max(least[c], min(WORD, longest))
    widths, tight = _columns(natural, least, room - 2 * PAD_X * len(natural))
    lines: list[Line] = []
    top = 0.0
    for r, row in enumerate(block.rows):
        cells = [_pieces(spans, widths[c] + 0.001, face, r == 0) for c, spans in enumerate(row)]
        left = 0.0
        for c, cell in enumerate(cells):
            for n, w in enumerate(cell):
                by = (widths[c] - w) * {"left": 0, "center": 0.5, "right": 1}[block.aligns[c]]
                lines.append(Line(left + PAD_X + by, top + PAD_Y + n * LINE_HEIGHT, w, LINE_HEIGHT))
            left += widths[c] + 2 * PAD_X
        top += max([1, *map(len, cells)]) * LINE_HEIGHT + 2 * PAD_Y
    return Laid(1, sum(widths) + 2 * PAD_X * len(widths), top, lines, tight)


def _code(block: Block, room: float, cut: bool) -> Laid:
    inner = max(0.01, room - 2 * CODE_PADDING)
    face = Face("mono")
    lines: list[Line] = []
    widest, top = 0.0, CODE_PADDING
    for text in block.lines or [""]:
        indent = width(text[: len(text) - len(text.lstrip(" "))], face) * CODE_SCALE
        hang = min(indent + CODE_HANG * CODE_SCALE, MAX_HANG * inner)
        wide = math.inf if cut else inner / CODE_SCALE
        for n, w in enumerate(_pieces([Span(text)] if text else [], wide, face, hang=hang / CODE_SCALE)):
            x = hang if n else 0
            widest = max(widest, x + w * CODE_SCALE)
            lines.append(Line(CODE_PADDING + x, top, min(w * CODE_SCALE, room), LINE_HEIGHT * CODE_SCALE))
            top += LINE_HEIGHT * CODE_SCALE
    return Laid(1, min(room, widest + 2 * CODE_PADDING), top + CODE_PADDING, lines)


def _rich(blocks: list[Block], room: float, face: Face, align: str, cut: bool, in_words: bool) -> Laid:
    lines: list[Line] = []
    items: list[Line] = []
    top = widest = items_width = 0.0
    tight = False

    def close_list() -> None:
        nonlocal widest, items, items_width
        by = 0 if align == "left" else (room - items_width) / 2
        lines.extend(line._replace(x=line.x + by) for line in items)
        if items:
            widest = max(widest, by + items_width)
        items, items_width = [], 0.0

    for n, block in enumerate(blocks):
        if block.kind != "item":
            close_list()
        if block.kind in ("code", "table"):
            gap = CODE_GAP if block.kind == "code" else TABLE_GAP
            laid = _code(block, room, cut) if block.kind == "code" else _table(block, room, face)
            top += gap if n else 0
            left = (room - laid.w) / 2 if align != "left" and block.kind == "table" else 0
            lines.extend(line._replace(x=line.x + left, top=line.top + top) for line in laid.lines)
            widest = max(widest, left + laid.w)
            tight = tight or laid.tight
            top += laid.h + (gap if n < len(blocks) - 1 else 0)
            continue
        scale = HEADING_SCALE[block.level - 1] if block.kind == "heading" else 1
        indent = 0.0
        if block.kind == "item":
            label = width(block.label, face) + 0.4 if block.label else 0
            indent = block.level * LEVEL_INDENT + max(MARKER_ROOM, label)
        for w in _pieces(block.spans, max(0.01, room - indent) / scale, face, block.kind == "heading", in_words=in_words):
            right = indent + w * scale
            line = Line(indent, top, w * scale, LINE_HEIGHT * scale)
            if block.kind == "item":
                items.append(line)
                items_width = max(items_width, right)
            else:
                by = _shift(align, room, right)
                lines.append(line._replace(x=by))
                widest = max(widest, by + right)
            top += line.h
    close_list()
    return Laid(1, widest, top, lines, tight)


# --- a whole text ------------------------------------------------------------------------------


@lru_cache(maxsize=5000)
def lay_out(
    text: str, font: str | None, size: float, w: float = math.inf, h: float = math.inf, *,
    markdown: bool = False, always: bool = False, shrink: bool = False, align: str = "left", cut: bool = False, in_words: bool = False,
    weight: str | None = None, spacing: float = 0.0,
) -> Laid:  # fmt: skip
    """`text` in an area `w` by `h`, at `size` or with `shrink` at the largest size up to it at which it fits.
    With `always` Markdown counts as formatted also where it has no mark, as in a note. `align` is
    "left", "center" or "right"; at the right lists and tables are centred. `spacing` is the room between letters, in font sizes."""
    face = Face(font or "sans", weight=weight, spacing=0.0 if JOINED.search(text) else spacing)
    blocks = (parse(text) if always else formatted(text)) if markdown else None

    def at(s: float) -> Laid:
        room = max(1.0, w) / s
        laid = _typed(text, room, face, align, in_words) if blocks is None else _rich(blocks, room, face, align, cut, in_words)
        return _scaled(laid, s)

    def fits(laid: Laid) -> bool:
        return laid.h <= max(1.0, h) and not laid.tight

    largest = at(size)
    if not shrink or fits(largest):
        return largest
    low, high = at(MIN_FONT), size
    for _ in range(ROUNDS):
        middle = at((low.size + high) / 2)
        if fits(middle):
            low = middle
        else:
            high = middle.size
    return low


def lettered(obj: dict[str, Any]) -> dict[str, Any]:
    """The weight and the letter spacing of a text or shape, for lay_out."""
    weight = obj.get("weight")
    return {"weight": weight if weight in ("medium", "semibold") else None, "spacing": obj.get("letterSpacing") or 0.0}


def text_layout(obj: dict[str, Any]) -> Laid:
    """How a text object is laid out, from its top left corner."""
    return lay_out(obj["text"], obj.get("font"), obj["size"], obj.get("w") or math.inf, markdown=bool(obj.get("markdown")), cut=bool(obj.get("cutCode")), in_words=True, **lettered(obj))


def text_size(obj: dict[str, Any]) -> tuple[float, float]:
    """The width and height of a text object: its `w` when it has one."""
    laid = text_layout(obj)
    return obj.get("w") or laid.w, laid.h
