#!/usr/bin/env python3
"""Writes how wide the characters of malzeit's fonts are, for the coding agent's tool, which has no
fonts and estimates with this table how large a text is (ADR-6J145SFH).

    python3 -m venv /tmp/fonts-venv
    /tmp/fonts-venv/bin/pip install fonttools==4.69.1 brotli==1.2.1
    /tmp/fonts-venv/bin/python dev/measure_fonts.py

Run it after dev/cut_fonts.py, whose files in web/src/engine/fonts/ it reads. The table it writes,
agent/malzeit-room/widths.json, is committed, and neither the build nor dev/verify.py runs this
script; web/e2e/agent-measures.spec.ts fails when the table no longer fits the fonts.

The table has the four styles of each font, and in each the characters by their width in thousandths
of the font size; a font whose characters are all as wide has that width in place of them. It holds the
characters of the `base` files and of the ranges in MORE. A letter with an accent that is as wide as the
letter alone is left out, and so are the marks that take no room. Kerning is left out too: it moves a line
by a percent or so, and its pairs would make the table many times as large.

The weights between regular and bold have no table of their own. `weights` says for each font how far they are on the
way from the regular width to the bold one, the same for all characters: that is right to 3 thousandths of the font size.
"""

from __future__ import annotations

import json
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "web" / "src" / "engine" / "fonts"
OUT = ROOT / "agent" / "malzeit-room" / "widths.json"
STYLES = {"regular": ("roman", 400), "bold": ("roman", 700), "italic": ("italic", 400), "bold-italic": ("italic", 700)}


WEIGHTS = {"medium": 500, "semibold": 600}


MORE = [(0x100, 0x17F), (0x218, 0x21B), (0x370, 0x3FF), (0x400, 0x45F), (0x490, 0x491), (0x2190, 0x22FF), (0x25A0, 0x2612), (0x2713, 0x2718)]


def widths(face: str, weight: int) -> dict[str, int]:
    """The width of each character of the face at `weight`, in thousandths of the font size."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer

    out = {}
    for part in ("base", "ext"):
        font = instancer.instantiateVariableFont(TTFont(FONTS / ("%s-%s.woff2" % (face, part))), {"wght": weight})
        em = font["head"].unitsPerEm
        for code, glyph in font.getBestCmap().items():
            wanted = part == "base" or any(first <= code <= last for first, last in MORE)
            if wanted and unicodedata.category(chr(code)) not in ("Mn", "Cf"):
                out[chr(code)] = round(font["hmtx"][glyph][0] * 1000 / em)
    return out


def way_to_bold(font: str, weight: int) -> float:
    """How far the characters of `font` are at `weight` from their regular width to their bold one, by the least squares."""
    over = under = 0.0
    for slant in ("roman", "italic"):
        regular, between, bold = (widths("%s-%s" % (font, slant), w) for w in (400, weight, 700))
        for char, width in between.items():
            whole = bold[char] - regular[char]
            over += whole * (width - regular[char])
            under += whole * whole
    return round(over / under, 2) if under else 0


def table(found: dict[str, int]) -> dict[str, str] | int:
    """`found` as the characters by width, or the one width all have."""
    if len(set(found.values())) == 1:
        return next(iter(found.values()))
    out: dict[int, str] = {}
    for char, width in sorted(found.items()):
        plain = unicodedata.normalize("NFD", char)[0]
        if plain == char or found.get(plain) != width:
            out[width] = out.get(width, "") + char
    return {str(width): chars for width, chars in sorted(out.items())}


def readable(text: str) -> str:
    """`text` with the blanks that look like others written by their number."""
    return "".join("\\u%04x" % ord(c) if c not in " \n" and unicodedata.category(c)[0] in "ZC" else c for c in text)


def main() -> int:
    names = ("sans", "serif", "mono", "hand")
    weights = {font: {name: way_to_bold(font, weight) for name, weight in WEIGHTS.items()} for font in names}
    fonts = {font: {style: table(widths("%s-%s" % (font, slant), weight)) for style, (slant, weight) in STYLES.items()} for font in names}
    OUT.write_text(readable(json.dumps({"weights": weights, **fonts}, ensure_ascii=False, indent=1)) + "\n", encoding="utf-8", newline="\n")
    print("measure_fonts: %s, %.0f KB" % (OUT.relative_to(ROOT), OUT.stat().st_size / 1000))
    return 0


if __name__ == "__main__":
    sys.exit(main())
