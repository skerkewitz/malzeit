#!/usr/bin/env python3
"""Turns Lucide icons into entries for web/src/ui/icons.ts (ADR-6HVT2XQS).

    python3 dev/lucide_icon.py lasso.svg                 #   lasso: "…", // lasso
    python3 dev/lucide_icon.py snap=magnet.svg           #   snap: "…", // magnet

Each argument is an SVG file of the lucide-static package (its icons/ folder), optionally with
the name the icon gets in malzeit before an equals sign. icons.ts holds one string of path data
per icon, so the script turns Lucide's rect, circle, ellipse, line, polyline and polygon into
path data, which draws the same. Copy the printed line into ICONS and keep the version noted
at the top of icons.ts in step. Standard library only, Python 3.9 or later.
"""

from __future__ import annotations

import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

NUMBER = re.compile(r"-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?")
CAMEL = re.compile(r"-([a-z0-9])")


def num(value: float) -> str:
    text = f"{value:.3f}".rstrip("0").rstrip(".")
    return "0" if text == "-0" else text


def nums(*values: float) -> str:
    """Numbers as path data writes them: a space between two, none before a minus sign."""
    text = ""
    for value in values:
        written = num(value)
        text += written if not text or written.startswith("-") else " " + written
    return text


def attr(element: ET.Element, name: str, default: float = 0.0) -> float:
    value = element.get(name)
    return default if value is None else float(value)


def absolute_start(d: str) -> str:
    """A path that starts with a relative moveto, made to start with an absolute one.

    Joined behind another path, a leading `m` would move relative to that path's end. Its first
    pair is absolute anyway; the pairs after it are relative linetos and stay so with an `l`.
    """
    d = d.strip()
    if not d.startswith("m"):
        return d
    match = re.match(r"m([^a-zA-Z]*)", d)
    assert match is not None
    args = match.group(1)
    second = list(NUMBER.finditer(args))[1]
    head = "M" + args[: second.end()].strip()
    pairs = args[second.end():].strip(" ,")
    if pairs:
        head += "l" + pairs
    return head + d[match.end():]


def ellipse(cx: float, cy: float, rx: float, ry: float) -> str:
    return f"M{nums(cx - rx, cy)}a{nums(rx, ry, 0, 1, 0, 2 * rx, 0)}a{nums(rx, ry, 0, 1, 0, -2 * rx, 0)}"


def rect(element: ET.Element) -> str:
    x, y = attr(element, "x"), attr(element, "y")
    w, h = attr(element, "width"), attr(element, "height")
    rx_given, ry_given = element.get("rx"), element.get("ry")
    rx = float(rx_given if rx_given is not None else ry_given or 0)
    ry = float(ry_given if ry_given is not None else rx_given or 0)
    rx, ry = min(rx, w / 2), min(ry, h / 2)
    if not rx or not ry:
        return f"M{nums(x, y)}h{num(w)}v{num(h)}h{num(-w)}z"
    def corner(dx: float, dy: float) -> str:
        return "a" + nums(rx, ry, 0, 0, 1, dx, dy)

    return (
        f"M{nums(x + rx, y)}h{num(w - 2 * rx)}{corner(rx, ry)}v{num(h - 2 * ry)}{corner(-rx, ry)}"
        f"h{num(2 * rx - w)}{corner(-rx, -ry)}v{num(2 * ry - h)}{corner(rx, -ry)}z"
    )


def points(element: ET.Element, close: bool) -> str:
    values = NUMBER.findall(element.get("points", ""))
    pairs = [f"{values[i]} {values[i + 1]}" for i in range(0, len(values) - 1, 2)]
    return "M" + " ".join(pairs) + ("z" if close else "")


def path_data(svg: str) -> str:
    """The path data that draws every element of a Lucide SVG."""
    root = ET.fromstring(svg)
    parts = []
    for element in root:
        tag = element.tag.rsplit("}", 1)[-1]
        if element.get("fill") not in (None, "none") or element.get("stroke-width") is not None:
            raise ValueError(f"<{tag}> is drawn differently from the others; icons.ts cannot hold it")
        if tag == "path":
            parts.append(absolute_start(element.get("d", "")))
        elif tag == "line":
            x1, y1, x2, y2 = (attr(element, name) for name in ("x1", "y1", "x2", "y2"))
            parts.append(f"M{nums(x1, y1)}L{nums(x2, y2)}")
        elif tag == "rect":
            parts.append(rect(element))
        elif tag == "circle":
            r = attr(element, "r")
            parts.append(ellipse(attr(element, "cx"), attr(element, "cy"), r, r))
        elif tag == "ellipse":
            parts.append(ellipse(attr(element, "cx"), attr(element, "cy"), attr(element, "rx"), attr(element, "ry")))
        elif tag in ("polyline", "polygon"):
            parts.append(points(element, tag == "polygon"))
        else:
            raise ValueError(f"<{tag}> is not an element a Lucide icon uses")
    return "".join(parts)


def entry(argument: str) -> str:
    name, _, file = argument.rpartition("=")
    path = Path(file)
    lucide = path.stem
    name = name or CAMEL.sub(lambda m: m.group(1).upper(), lucide)
    return f'  {name}: "{path_data(path.read_text(encoding="utf-8"))}", // {lucide}'


def main(argv: list[str] | None = None) -> int:
    arguments = sys.argv[1:] if argv is None else argv
    if not arguments or arguments[0] in ("-h", "--help"):
        print(__doc__)
        return 0 if arguments else 2
    for argument in arguments:
        print(entry(argument))
    return 0


if __name__ == "__main__":
    sys.exit(main())
