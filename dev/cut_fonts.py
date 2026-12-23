#!/usr/bin/env python3
"""Cuts malzeit's fonts from the originals into web/src/engine/fonts/ (ADR-6J02RJ9Y).

    python3 -m venv /tmp/fonts-venv
    /tmp/fonts-venv/bin/pip install fonttools==4.69.1 brotli==1.2.1
    /tmp/fonts-venv/bin/python dev/cut_fonts.py /tmp/font-originals

Only for changing the fonts: the files it writes are committed, and neither the build nor
dev/verify.py runs it. The originals are the variable fonts of Google Fonts at the commit in
SOURCE. What is missing in the folder given is downloaded there, and every original has to have
the SHA-256 below, so the same versions of fontTools and Brotli write the same files again.

Of each font it keeps the weights 400 to 700 and the characters of LATIN and OTHER, and writes
each face as two files: `base` holds what nearly every text needs, `ext` the rest, so that a
picture saved as SVG can carry the smaller part alone. It writes fonts.json with the characters
in each file, the licence text of each font beside the files, and LICENSE-fonts for the release.

All fonts get the same ascent and descent, one em together. A line of text then sits at the same
height in every font, and the canvas, which counts from the top of the em square, agrees with
the text field, which counts from the ascent. Of the features that change letters it keeps those
a script needs, and the alternates of the handwritten font, which are as wide as the letters
they stand for. Ligatures go: a "->" has to stay the two characters somebody typed.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "src" / "engine" / "fonts"
LICENCE = ROOT / "LICENSE-fonts"
SOURCE = "https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/"

# The name in malzeit, the font, its folder at the source, and for the upright face, the italic
# one and the licence: the file and its SHA-256.
FONTS = [
    (
        "sans",
        "Inter 4.001",
        "inter",
        [
            ("Inter[opsz,wght].ttf", "29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031"),
            ("Inter-Italic[opsz,wght].ttf", "acd98e64795781b2058f07b18475e0ecee2a0fe2b42a49e2f9e37d0d6bf66ce6"),
        ],
        ("OFL.txt", "5b9321a4298cfeb6b34354164a1c3afc3db114569984c502b9b35d988fd58c57"),
    ),
    (
        "serif",
        "Source Serif 4, version 4.004",
        "sourceserif4",
        [
            ("SourceSerif4[opsz,wght].ttf", "97b2d4da6e3cb494b5a1e66ae176914d852ccabef49e0c02c0df25f3e39aca0b"),
            ("SourceSerif4-Italic[opsz,wght].ttf", "15fbc7e4679489a501998c3669272637a6646388ef7e4bd77eebb5bf967a1f42"),
        ],
        ("OFL.txt", "5f94c3fd3a23131a417ab5a0c8452de57e70c3cfb9f604d88241f7065ebf9fd9"),
    ),
    (
        "mono",
        "JetBrains Mono 2.211",
        "jetbrainsmono",
        [
            ("JetBrainsMono[wght].ttf", "48715a42ec242c21e9f02692891e147d022299a52e48d5e413e1a942193ffeda"),
            ("JetBrainsMono-Italic[wght].ttf", "85ae2a5cd3f56baf1ce1c21a851322c58e3d8fbe8e8ad4a4d090a820dd7fe558"),
        ],
        ("OFL.txt", "b2fe5e8987594e9ffd1d2ca52a2f5d73eb8335243893c5d6254b5ad69269591d"),
    ),
    (
        "hand",
        "Shantell Sans 1.011",
        "shantellsans",
        [
            ("ShantellSans[BNCE,INFM,SPAC,wght].ttf", "d98a7913853f78d71aa0b86daf66b5eddb5a3266c07bfd51ef70632b88c41084"),
            ("ShantellSans-Italic[BNCE,INFM,SPAC,wght].ttf", "269eb72414b3e7eb66fe5159ce507a61266485c41dbcbc1b44a25fadeb4a2c71"),
        ],
        ("OFL.txt", "ebfce7d104d597c385b71e9fbf8f0e2034e73320f857086105dc265b82c05caa"),
    ),
]
FACES = ["roman", "italic"]

# The axes a font can have besides the weight, each at one value: text size, and a handwriting
# that neither bounces nor spreads.
AXES = {"wght": (400, 700), "opsz": 14, "INFM": 0, "BNCE": 0, "SPAC": 0}
ASCENT = 0.86
KEEP = ["kern", "mark", "mkmk", "ccmp", "locl"]
ALTERNATES = {"hand": ["calt"]}

Ranges = "list[tuple[int, int]]"
LATIN: Ranges = [
    (0x20, 0x7E), (0xA0, 0xFF), (0x131, 0x131), (0x152, 0x153), (0x160, 0x161), (0x178, 0x178), (0x17D, 0x17E),
    (0x2C6, 0x2C6), (0x2DA, 0x2DA), (0x2DC, 0x2DC), (0x300, 0x304), (0x308, 0x308), (0x2000, 0x200D), (0x2010, 0x2027),
    (0x202F, 0x203A), (0x2044, 0x2044), (0x20AC, 0x20AC), (0x2116, 0x2116), (0x2122, 0x2122), (0x2190, 0x2195),
    (0x21D2, 0x21D2), (0x21D4, 0x21D4), (0x2212, 0x2212), (0x221E, 0x221E), (0x2248, 0x2248), (0x2260, 0x2260),
    (0x2264, 0x2265), (0x25CF, 0x25CF), (0x2713, 0x2713), (0x2717, 0x2717),
]  # fmt: skip
OTHER: Ranges = [
    (0x100, 0x24F), (0x259, 0x259), (0x2B0, 0x2FF), (0x370, 0x3FF), (0x400, 0x45F), (0x490, 0x491), (0x1E00, 0x1EFF),
    (0x2000, 0x20C0), (0x2100, 0x22FF), (0x25A0, 0x2612), (0x2713, 0x2718), (0xFB01, 0xFB02), (0xFFFD, 0xFFFD),
]  # fmt: skip


def original(folder: Path, source: str, sha: str) -> bytes:
    """The file `source` out of `folder`, downloaded into it if need be."""
    path = folder / source.replace("/", "-")
    if not path.is_file():
        address = SOURCE + source.replace("[", "%5B").replace("]", "%5D").replace(",", "%2C")
        print("cut_fonts: downloading " + address)
        with urllib.request.urlopen(address, timeout=60) as answer:
            path.write_bytes(answer.read())
    data = path.read_bytes()
    found = hashlib.sha256(data).hexdigest()
    if found != sha:
        raise SystemExit("cut_fonts: %s has the SHA-256 %s, not %s" % (path, found, sha))
    return data


def characters(ranges: Ranges) -> set[int]:
    return {c for first, last in ranges for c in range(first, last + 1)}


def spans(codes: set[int]) -> str:
    """The characters as the unicode-range of a font face."""
    out: list[list[int]] = []
    for c in sorted(codes):
        if out and out[-1][1] == c - 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ",".join("U+%X" % a if a == b else "U+%X-%X" % (a, b) for a, b in out)


def loaded(data: bytes):
    from fontTools.ttLib import TTFont

    return TTFont(io.BytesIO(data), lazy=False, recalcTimestamp=False)


def saved(font) -> bytes:
    out = io.BytesIO()
    font.save(out)
    return out.getvalue()


def narrowed(data: bytes) -> bytes:
    """The font with the weights malzeit uses and nothing else to vary, and malzeit's ascent."""
    from fontTools.varLib import instancer

    font = loaded(data)
    font = instancer.instantiateVariableFont(font, {a.axisTag: AXES[a.axisTag] for a in font["fvar"].axes})
    em = font["head"].unitsPerEm
    ascent = round(em * ASCENT)
    for table, names in (("hhea", ("ascent", "descent", "lineGap")), ("OS/2", ("sTypoAscender", "sTypoDescender", "sTypoLineGap"))):
        for name, value in zip(names, (ascent, ascent - em, 0)):
            setattr(font[table], name, value)
    font["OS/2"].fsSelection |= 1 << 7  # USE_TYPO_METRICS
    if "MVAR" in font:
        del font["MVAR"]
    # Written and read once more, since the subsetter trips over glyphs that lost their variations.
    font = loaded(saved(font))
    for glyph in font.getGlyphOrder():
        font["gvar"].variations.setdefault(glyph, [])
    return font


def cut(data: bytes, codes: set[int], features: list[str]) -> tuple[bytes, set[int]]:
    """The file with `codes`, and which of them the font has."""
    from fontTools import subset

    font = narrowed(data)
    options = subset.Options()
    options.layout_features = features
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codes)
    subsetter.subset(font)
    font.flavor = "woff2"
    return saved(font), codes & set(font.getBestCmap())


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Cut malzeit's fonts from the originals.")
    parser.add_argument("originals", type=Path, help="a folder of its own for the original fonts")
    folder = parser.parse_args(argv).originals
    folder.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    base = characters(LATIN)
    parts = {"base": base, "ext": characters(OTHER) - base}
    holds: dict[str, str] = {}
    texts = []
    total = 0
    for name, title, place, files, (licence, licence_sha) in FONTS:
        text = original(folder, "%s/%s" % (place, licence), licence_sha).decode("utf-8").replace("\r\n", "\n").strip() + "\n"
        (OUT / (name + ".OFL.txt")).write_text(text, encoding="utf-8", newline="\n")
        texts.append("%s\n%s\n\n%s" % (title, "-" * len(title), text))
        for face, (file, sha) in zip(FACES, files):
            data = original(folder, "%s/%s" % (place, file), sha)
            for part, codes in parts.items():
                key = "%s-%s-%s" % (name, face, part)
                made, held = cut(data, codes, KEEP + ALTERNATES.get(name, []))
                (OUT / (key + ".woff2")).write_bytes(made)
                holds[key] = spans(held)
                total += len(made)
                print("cut_fonts: %s, %d characters, %.0f KB" % (key, len(held), len(made) / 1000))
    (OUT / "fonts.json").write_text(json.dumps(holds, indent=2) + "\n", encoding="utf-8", newline="\n")
    head = "Licences of the fonts in the built app\n======================================\n\nmalzeit carries parts of the fonts below, cut by dev/cut_fonts.py.\n"
    LICENCE.write_text(head + "".join("\n\n" + t for t in texts), encoding="utf-8", newline="\n")
    print("cut_fonts: %.0f KB in all" % (total / 1000))
    return 0


if __name__ == "__main__":
    sys.exit(main())
