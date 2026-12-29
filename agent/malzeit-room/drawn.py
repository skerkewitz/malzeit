"""How shapes and connectors are drawn, as far as it says where their texts are: the outline of a shape and the
area of its text, the way of a connector and the boxes of its texts (ADR-6J145SFH). The app has it in
web/src/engine/shapes.ts, connectorPath.ts, elbowWay.ts and connectorText.ts, and testdata/texts/ holds cases that
both are tested with. A kind of shape that is not known here has neither outline nor area.
"""

from __future__ import annotations

import math
from functools import lru_cache
from typing import Any, NamedTuple

from measure import Laid, lay_out, lettered, text_size
from objects import box_around, corners_of, turned_loop

Object = dict[str, Any]
Box = tuple[float, float, float, float]
Point = tuple[float, float]
Loop = list[Point]

TEXT_MARGIN, FULL_MARGIN_FROM, TEXT_SIZE = 8, 44, 24
"""The space between a shape's edge and its text, and the shorter side below which that space gets smaller."""
NOTE_PADDING, NOTE_SIZE = 16, 32
STEPS = 12
"""The parts a quarter of an ellipse is cut into."""
ROOM_STEPS, MIN_SHARE, MIN_ROOM = 24, 0.1, 24
"""Of the room for text in a polygon: the steps its box is cut at each way, and the least share of the box and the
least width a place for text has."""
ARC_START, ARC_END = 225, 135
"""Where an arc runs that says neither, in degrees from the top, clockwise."""
SLOPED = ("hexagon", "parallelogram-right", "parallelogram-left", "trapezoid", "trapezoid-down")


# --- shapes ------------------------------------------------------------------------------------


def _arc(cx: float, cy: float, rx: float, ry: float, start: float, end: float) -> Loop:
    n = max(1, math.ceil(abs(end - start) / (math.pi / 2) - 1e-9)) * STEPS
    return [(cx + rx * math.cos(start + (end - start) * i / n), cy + ry * math.sin(start + (end - start) * i / n)) for i in range(n + 1)]


def _corners(obj: Object) -> list[float]:
    """The radii of a rectangle's corners as drawn, top left first and clockwise."""
    w, h, radius = obj["w"], obj["h"], obj.get("radius") or 0
    tl, tr, br, bl = radius if isinstance(radius, list) else [radius] * 4
    f = min([1.0, *(side / (a + b) for side, a, b in ((w, tl, tr), (h, tr, br), (w, br, bl), (h, bl, tl)) if a + b > side)])
    return [tl * f, tr * f, br * f, bl * f]


@lru_cache(maxsize=500)
def _cloud(aspect: float) -> tuple[Loop, Box]:
    """The outline of a cloud in the unit box, and the ellipse its bulges sit on: its centre and half axes."""
    rx, ry = aspect / 2, 0.5
    count = min(12, max(8, math.floor(6 + 2 * max(rx, ry) / min(rx, ry) + 0.5)))
    around = [(rx * math.cos(t), ry * math.sin(t)) for t in (-math.pi / 2 + i / 360 * math.pi * 2 for i in range(361))]
    lengths = [0.0]
    for a, b in zip(around, around[1:]):
        lengths.append(lengths[-1] + math.dist(a, b))
    points, j = [], 0
    for k in range(count):
        at = (k + 0.5) / count * lengths[-1]
        while lengths[j + 1] < at:
            j += 1
        f = (at - lengths[j]) / ((lengths[j + 1] - lengths[j]) or 1)
        points.append((around[j][0] + f * (around[j + 1][0] - around[j][0]), around[j][1] + f * (around[j + 1][1] - around[j][1])))
    loop: Loop = []
    for p, q in zip(points, points[1:] + points[:1]):
        mx, my, r = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.dist(p, q) / 2
        a = math.atan2(p[1] - my, p[0] - mx)
        out = math.hypot(mx + r * math.cos(a + math.pi / 2), my + r * math.sin(a + math.pi / 2)) > math.hypot(mx, my)
        loop += _arc(mx, my, r, r, a, a + math.pi if out else a - math.pi)
    x, y, w, h = box_around(loop)
    return [((px - x) / w, (py - y) / h) for px, py in loop], (-x / w, -y / h, rx / w, ry / h)


def _person(w: float, h: float) -> tuple[float, float, float, float]:
    r = min(w * 0.3, h * 0.2)
    top, neck = 1.8 * r, r * 0.6
    return r, top, neck, max(0, min(w / 2 - neck, (h - top) / 2, 1.4 * r))


def _curve_through(a: Point, b: Point, c: Point, d: Point) -> Loop:
    """The step from b to c of the smooth line through all four, without b: a centripetal Catmull-Rom curve written as a cubic one
    (web/src/engine/curve.ts)."""
    k1, k2, k3 = (max(math.sqrt(math.dist(p, q)), 1e-6) for p, q in ((a, b), (b, c), (c, d)))
    p1 = [b[i] + (k1 * k1 * (c[i] - b[i]) + k2 * k2 * (b[i] - a[i])) / (3 * k1 * (k1 + k2)) for i in (0, 1)]
    p2 = [c[i] + (k3 * k3 * (b[i] - c[i]) + k2 * k2 * (c[i] - d[i])) / (3 * k3 * (k3 + k2)) for i in (0, 1)]
    out = []
    for step in range(1, STEPS + 1):
        t = step / STEPS
        s = 1 - t
        x, y = (s * s * s * b[i] + 3 * s * s * t * p1[i] + 3 * s * t * t * p2[i] + t * t * t * c[i] for i in (0, 1))
        out.append((x, y))
    return out


def _smooth(obj: Object) -> set[int]:
    """The places of the smooth corners of a polygon (ADR-6J4ZK2WZ)."""
    return {i for i in obj.get("smooth") or [] if i < len(obj["corners"])}


def _polygon(obj: Object) -> Loop:
    """The outline of a polygon: through its smooth corners as a curve, and straight between two sharp ones."""
    points = [(obj["x"] + fx * obj["w"], obj["y"] + fy * obj["h"]) for fx, fy in obj["corners"]]
    smooth = _smooth(obj)
    if not smooth:
        return points
    n = len(points)
    out = [points[0]]
    for i in range(n):
        b, c = points[i], points[(i + 1) % n]
        if i not in smooth and (i + 1) % n not in smooth:
            out.append(c)
            continue
        before = points[i - 1] if i in smooth else (2 * b[0] - c[0], 2 * b[1] - c[1])
        after = points[(i + 2) % n] if (i + 1) % n in smooth else (2 * c[0] - b[0], 2 * c[1] - b[1])
        out += _curve_through(before, b, c, after)
    return out[:-1]


@lru_cache(maxsize=2000)
def _room(loop: tuple[Point, ...], sharp: tuple[Point, ...]) -> Box | None:
    """The largest rectangle inside the outline `loop` of a polygon with the sharp corners `sharp`, all in shares of its box
    (web/src/engine/polygon.ts)."""

    def lines(axis: int) -> list[float]:
        low, high = min(0, *(p[axis] for p in loop)), max(1, *(p[axis] for p in loop))
        return sorted({*(low + (high - low) * i / ROOM_STEPS for i in range(ROOM_STEPS + 1)), *(c[axis] for c in sharp)})

    xs, ys = lines(0), lines(1)
    best, most = None, 0.0
    tops = [0] * (len(xs) - 1)
    for row, (y0, y1) in enumerate(zip(ys, ys[1:])):
        middle = (y0 + y1) / 2
        sides, crossings = [], []
        for (ax, ay), (bx, by) in zip(loop, loop[1:] + loop[:1]):
            if max(ay, by) <= y0 + 1e-9 or min(ay, by) >= y1 - 1e-9:
                continue
            a, b = (ax, bx) if ay == by else (ax + (bx - ax) * (y - ay) / (by - ay) for y in (max(y0, min(ay, by)), min(y1, max(ay, by))))
            sides.append((min(a, b) + 1e-9, max(a, b) - 1e-9))
            if (ay <= middle) != (by <= middle):
                crossings.append(ax + (bx - ax) * (middle - ay) / (by - ay))
        inside = [
            not any(right > low and left < high for low, high in sides) and sum(x < (left + right) / 2 for x in crossings) % 2 == 1
            for left, right in zip(xs, xs[1:])
        ]
        tops = [top if free else row + 1 for top, free in zip(tops, inside)]
        for right in range(len(inside)):
            top, left = 0, right
            while left >= 0 and inside[left]:
                top = max(top, tops[left])
                w, h = xs[right + 1] - xs[left], y1 - ys[top]
                if w >= MIN_SHARE and h >= MIN_SHARE and w * h > most + 1e-9:
                    best, most = (xs[left], ys[top], w, h), w * h
                left -= 1
    return best


def room_in(obj: Object) -> Box | None:
    """The largest rectangle inside a polygon on the board, before that turns."""
    corners = tuple((x, y) for x, y in obj["corners"])
    smooth = _smooth(obj)
    if not smooth:
        room = _room(corners, corners)
    elif obj["w"] <= 0 or obj["h"] <= 0:
        return None
    else:
        loop = _polygon({**obj, "x": 0, "y": 0})
        room = _room(tuple((x / obj["w"], y / obj["h"]) for x, y in loop), tuple(c for i, c in enumerate(corners) if i not in smooth))
    return room and (obj["x"] + room[0] * obj["w"], obj["y"] + room[1] * obj["h"], room[2] * obj["w"], room[3] * obj["h"])


def _aspect(w: float, h: float) -> float:
    return max(math.floor(w / h * 1000 + 0.5) / 1000, 0.001)


def _arc_outline(obj: Object) -> Loop:
    """The outline of an arc (web/src/engine/arc.ts and shapes.ts): there and back along its line without a fill, else
    around the pie piece or the ring segment. A full ring goes in to its hole and out again at the same place."""
    rx, ry = obj["w"] / 2, obj["h"] / 2
    cx, cy = obj["x"] + rx, obj["y"] + ry
    begin, end = obj.get("arcStart", ARC_START), obj.get("arcEnd", ARC_END)
    sweep = (end - begin) % 360 or 360
    start = math.radians(begin - 90)
    line = _arc(cx, cy, rx, ry, start, start + math.radians(sweep))
    if "fill" not in obj:
        return line if sweep == 360 else line + line[-2:0:-1]
    hole = obj.get("hole", 0)
    if hole:
        return line + _arc(cx, cy, hole * rx, hole * ry, start + math.radians(sweep), start)
    return line if sweep == 360 else [(cx, cy), *line]


def on_form(obj: Object, x: float, y: float) -> Point:
    """Where an end at (x, y) in the box of `obj` is on its form: there, but for an arc the nearest place of what is
    drawn of it, of two as near the first (web/src/engine/connectors.ts, onForm)."""
    if obj.get("type") != "shape" or obj.get("shape") != "arc":
        return x, y
    loop = _arc_outline(obj)
    if _inside((x, y), loop):
        return x, y
    rx, ry, hole = obj["w"] / 2, obj["h"] / 2, obj.get("hole", 0) if "fill" in obj else 0
    if hole and rx and ry:
        # Out of the hole of a ring halfway into the ring, so that the line stops at the edge it comes to.
        across, down = (x - obj["x"]) / rx - 1, (y - obj["y"]) / ry - 1
        begin, to = obj.get("arcStart", ARC_START), math.atan2(down, across)
        if math.hypot(across, down) <= hole and (math.degrees(to) + 90 - begin) % 360 <= ((obj.get("arcEnd", ARC_END) - begin) % 360 or 360):
            middle = (1 + hole) / 2
            return obj["x"] + rx * (1 + middle * math.cos(to)), obj["y"] + ry * (1 + middle * math.sin(to))
    best, least = loop[0], math.inf
    for (ax, ay), (bx, by) in zip(loop, loop[1:] + loop[:1]):
        dx, dy = bx - ax, by - ay
        length = dx * dx + dy * dy
        t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / length)) if length else 0
        near = (ax + t * dx, ay + t * dy)
        far = math.dist(near, (x, y))
        if far < least - 1e-9:
            best, least = near, far
    return best


def outline(obj: Object) -> Loop | None:
    """The outline of an object that connectors can stick to, or None when it is not known."""
    loop = _upright(obj)
    return turned_loop(loop, obj) if loop else loop


def _upright(obj: Object) -> Loop | None:
    """The same before the object turns."""
    if obj["type"] == "text":
        w, h = text_size(obj)
        return corners_of((obj["x"], obj["y"], w, h))
    x, y, w, h = obj["x"], obj["y"], obj["w"], obj["h"]
    box = corners_of((x, y, w, h))
    if obj["type"] != "shape":
        return box
    kind, cx, cy, s = obj["shape"], x + w / 2, y + h / 2, min(w, h) / 4
    if kind == "rect":
        out: Loop = []
        centres = ((1, 1), (-1, 1), (-1, -1), (1, -1))
        for n, (r, corner, (dx, dy)) in enumerate(zip(_corners(obj), box, centres)):
            out += _arc(corner[0] + dx * r, corner[1] + dy * r, r, r, math.pi + n * math.pi / 2, math.pi + (n + 1) * math.pi / 2) if r else [corner]
        return out
    if kind in ("double-box", "document", "cylinder"):
        if kind == "double-box":
            return box
        if kind == "cylinder":
            ry = min(w, h) / 6
            return _arc(cx, y + ry, w / 2, ry, math.pi, 2 * math.pi) + _arc(cx, y + h - ry, w / 2, ry, 0, math.pi)
        a = min(w / 10, h / 12)
        wave = [(x + w * (1 - i / 24), y + h - a - a * 3 * math.sqrt(3) * 2 * (i / 24) * (1 - i / 24) * (1 - 2 * i / 24)) for i in range(25)]
        return box[:2] + wave
    if kind in ("ellipse", "double-circle"):
        return _arc(cx, cy, w / 2, h / 2, 0, 2 * math.pi)[:-1]
    if kind == "cloud":
        return [(x + u * w, y + v * h) for u, v in _cloud(_aspect(w, h))[0]] if w > 0 and h > 0 else box
    if kind == "person":
        r, top, neck, shoulder = _person(w, h)
        meets = math.asin(0.8)
        left = _arc(x + shoulder, y + top + shoulder, shoulder, shoulder, math.pi, 1.5 * math.pi)
        right = _arc(x + w - shoulder, y + top + shoulder, shoulder, shoulder, -math.pi / 2, 0)
        return [(x, y + h), *left, *_arc(cx, y + r, r, r, math.pi - meets, 2 * math.pi + meets), *right, (x + w, y + h)]
    if kind == "arc":
        return _arc_outline(obj)
    if kind == "polygon":
        return _polygon(obj)
    right, bottom = x + w, y + h
    return {
        "diamond": [(cx, y), (right, cy), (cx, bottom), (x, cy)],
        "hexagon": [(x + s, y), (right - s, y), (right, cy), (right - s, bottom), (x + s, bottom), (x, cy)],
        "parallelogram-right": [(x + s, y), (right, y), (right - s, bottom), (x, bottom)],
        "parallelogram-left": [(x, y), (right - s, y), (right, bottom), (x + s, bottom)],
        "trapezoid": [(x + s, y), (right - s, y), (right, bottom), (x, bottom)],
        "trapezoid-down": [(x, y), (right, y), (right - s, bottom), (x + s, bottom)],
        "flag": [(x, y), (right, y), (right, bottom), (x, bottom), (x + s, cy)],
    }.get(kind)


def frame_line_width(frame: Object) -> float:
    """The width of the outline of a frame (web/src/engine/frameLook.ts): 0 for the thin edge, which has no width on the board, and without
    an outline, which counts only with a fill."""
    if frame.get("outline") == "none" and frame.get("fill") != "none":
        return 0
    chosen = "color" in frame or frame.get("outline") in ("dashed", "dotted")
    return frame.get("width", 1 if chosen else 0)


def outline_width(shape: Object) -> float:
    """The width of the line around a shape: 0 without an outline, which counts only with a fill or a text (ADR-6J3V3P0S),
    on an arc only with a fill."""
    seen = "fill" in shape or (shape["shape"] != "arc" and (shape.get("text") or "").strip())
    return 0 if shape.get("outline") == "none" and seen else shape["width"]


def text_margin(obj: Object) -> float:
    """The space between the edge of a shape and its text: in proportion to the shorter side where that is short
    (ADR-6J5JYMNH)."""
    return min(TEXT_MARGIN, TEXT_MARGIN * min(obj["w"], obj["h"]) / FULL_MARGIN_FROM)


def text_area(obj: Object) -> Box | None:
    """The area the text of a shape is laid out in before that turns, or None when it is not known."""
    x, y, w, h, kind = obj["x"], obj["y"], obj["w"], obj["h"], obj["shape"]
    least, margin = min(w, h), text_margin(obj)
    left = top = right = bottom = 0.0
    """What the outline takes away on each side."""
    if kind == "rect":
        tl, tr, br, bl = (max(0, r * (1 - math.sqrt(0.5)) - margin) for r in _corners(obj))
        left, top, right, bottom = max(tl, bl), max(tl, tr), max(tr, br), max(br, bl)
    elif kind in ("ellipse", "arc", "double-circle"):
        gap = least / 12 if kind == "double-circle" else 0
        left = right = (w - (w - 2 * gap) * math.sqrt(0.5)) / 2
        top = bottom = (h - (h - 2 * gap) * math.sqrt(0.5)) / 2
    elif kind == "diamond":
        left, top, right, bottom = w / 4, h / 4, w / 4, h / 4
    elif kind == "cylinder":
        top, bottom = least / 3, least / 6
    elif kind == "cloud":
        if w > 0 and h > 0:
            cx, cy, rx, ry = _cloud(_aspect(w, h))[1]
            left, right = (cx - rx * math.sqrt(0.5)) * w, (1 - cx - rx * math.sqrt(0.5)) * w
            top, bottom = (cy - ry * math.sqrt(0.5)) * h, (1 - cy - ry * math.sqrt(0.5)) * h
    elif kind == "person":
        r, _, _, shoulder = _person(w, h)
        left = right = min(w / 2, max(0, shoulder * (1 - math.sqrt(0.5)) - margin))
        top = 2 * r
    elif kind == "document":
        bottom = 2 * min(w / 10, h / 12)
    elif kind in SLOPED:
        left = right = max(0, least / 4 - margin / 2)
    elif kind == "polygon":
        room = room_in(obj)
        if room and room[2] >= MIN_ROOM + 2 * TEXT_MARGIN:
            left, top, right, bottom = room[0] - x, room[1] - y, x + w - room[0] - room[2], y + h - room[1] - room[3]
    elif kind == "flag":
        left = least / 4
    elif kind == "double-box":
        left = right = least / 8
    else:
        return None
    return x + left + margin, y + top + margin, max(1, max(0, w - left - right) - 2 * margin), max(1, max(0, h - top - bottom) - 2 * margin)


class Placed(NamedTuple):
    """The text of an object where it lies on the board, or would before that turns."""

    laid: Laid
    x: float
    top: float

    def lines(self) -> list[Box]:
        return [(self.x + line.x, self.top + line.top, line.w, line.h) for line in self.laid.lines if line.w > 0]


def text_in(obj: Object, narrow: float = 0) -> Placed | None:
    """The text inside a shape or a note, None without one or when the shape is not known. With `narrow` as
    if its letters were narrower by that share."""
    text = obj.get("text")
    if not isinstance(text, str) or not text.strip():
        return None
    markdown = bool(obj.get("markdown"))
    if obj["type"] == "note":
        area = (obj["x"] + NOTE_PADDING, obj["y"] + NOTE_PADDING, max(1, obj["w"] - 2 * NOTE_PADDING), max(1, obj["h"] - 2 * NOTE_PADDING))
        size, shrink, align = NOTE_SIZE, True, "left" if markdown else "center"
    else:
        found = text_area(obj)
        if found is None:
            return None
        area = found
        size, shrink, align = obj.get("textSize", TEXT_SIZE), obj.get("fit", "shrink") == "shrink", obj.get("textAlign", "center")
    x, y, w, h = area
    laid = lay_out(text, obj.get("font"), size, w * (1 + narrow), h, markdown=markdown, always=obj["type"] == "note", shrink=shrink, align=align, cut=bool(obj.get("cutCode")), **lettered(obj))
    return Placed(laid, x, y + (h - laid.h) / 2)


# --- geometry ----------------------------------------------------------------------------------


def _inside(p: Point, loop: Loop) -> bool:
    result = False
    for (ax, ay), (bx, by) in zip(loop, loop[-1:] + loop[:-1]):
        if (ay > p[1]) != (by > p[1]) and p[0] < (bx - ax) * (p[1] - ay) / (by - ay) + ax:
            result = not result
    return result


def _crossing(a: Point, b: Point, loop: Loop) -> float | None:
    """The share of the way from `a` to `b` at which it first crosses `loop`."""
    best = None
    rx, ry = b[0] - a[0], b[1] - a[1]
    for (cx, cy), (ex, ey) in zip(loop, loop[1:] + loop[:1]):
        dx, dy = ex - cx, ey - cy
        below = rx * dy - ry * dx
        if abs(below) < 1e-12:
            continue
        t = ((cx - a[0]) * dy - (cy - a[1]) * dx) / below
        u = ((cx - a[0]) * ry - (cy - a[1]) * rx) / below
        if 0 <= t <= 1 and 0 <= u <= 1 and (best is None or t < best):
            best = t
    return best


def _way_out(a: Point, b: Point, loop: Loop) -> float | None:
    """The share of the way from `a`, inside `loop`, to `b` at which it first comes out. Where a full ring goes in to its
    hole and out again, the way crosses the loop and is still inside."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    step = 1e-3 / (math.hypot(dx, dy) or 1)
    done = 0.0
    while done < 1:
        t = _crossing((a[0] + dx * done, a[1] + dy * done), b, loop)
        if t is None:
            return None
        at = done + t * (1 - done)
        done = at + step
        # One that starts on the outline comes out there, also where it goes on through the object.
        if at < step or not _inside((a[0] + dx * done, a[1] + dy * done), loop):
            return at
    return None


def crosses(points: Loop, box: Box) -> bool:
    """Whether the way along `points` runs through the inside of `box`."""
    x, y, w, h = box
    for a, b in zip(points, points[1:]):
        start, end = 0.0, 1.0
        for at, by, low, high in ((a[0], b[0] - a[0], x, x + w), (a[1], b[1] - a[1], y, y + h)):
            if by == 0:
                if at <= low or at >= high:
                    start = 2.0
                continue
            t, u = (low - at) / by, (high - at) / by
            start, end = max(start, min(t, u)), min(end, max(t, u))
        if start < end:
            return True
    return False


def _length(points: Loop) -> float:
    return sum(math.dist(a, b) for a, b in zip(points, points[1:]))


def _along(points: Loop, distance: float) -> Point:
    for a, b in zip(points, points[1:]):
        length = math.dist(a, b)
        if length >= distance and length > 0:
            t = distance / length
            return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        distance -= length
    return points[-1]


def _after(points: Loop, distance: float) -> Loop:
    """`points` without the first `distance` of their way."""
    for i, (a, b) in enumerate(zip(points, points[1:])):
        length = math.dist(a, b)
        if length > distance:
            return [_along([a, b], distance), *points[i + 1 :]]
        distance -= length
    return [points[-1], points[-1]]


# --- the way of a connector --------------------------------------------------------------------

STUB, CLEARANCE = 24, 12
"""How far an elbow runs out of an object before it turns, and what its segments keep from it."""


class _End(NamedTuple):
    at: Point
    bound: Object | None
    """What the connector holds of the object this end sticks to."""
    loop: Loop | None
    """The outline of that object, None when it is not there or not known."""
    size: tuple[float, float]
    """The width and height of its box before it turns; of a square when that is not known."""
    angle: float
    frame: bool
    exact: bool
    gap: float
    """How far the tip of the head, or at a frame the line without one, keeps from the middle of the outline."""


HEADS = {
    "arrow": (0.866, 0.866, 0.5), "triangle": (0.866, 0.866, 0.5), "hollow-triangle": (0.866, 0.866, 0.5),
    "diamond": (1, 0.5, 0.333), "hollow-diamond": (1, 0.5, 0.333), "circle": (0.667, 0.333, 0.333), "bar": (0, 0, 0.5), "cross": (0.667, 0.667, 0.333),
}  # fmt: skip
"""How long each head is, and how far back from its tip it is widest and by how much to each side, in the
lengths of an arrow's two lines."""


def _head(shape: str, line_width: float) -> tuple[float, float, float]:
    long, back, side = HEADS.get(shape, (0, 0, 0))
    return tuple(v * (8 + 3 * line_width) for v in (long, back, side))


def _within(p: Point, loop: Loop) -> bool:
    x, y, w, h = box_around(loop)
    return x + 1e-6 < p[0] < x + w - 1e-6 and y + 1e-6 < p[1] < y + h - 1e-6


def _end(line: Object, which: str, at: Point, held: dict[str, Object]) -> _End:
    bound = line.get(which)
    target = held.get(bound["id"]) if bound else None
    loop = outline(target) if target and target["type"] not in ("connector", "stroke") else None
    frame = bool(target) and target["type"] == "frame"
    exact = bool(bound and bound.get("exact")) and not frame
    painted = frame_line_width(target) if frame else outline_width(target) if loop and target["type"] == "shape" else 0
    size = (1, 1) if not target or not loop else text_size(target) if target["type"] == "text" else (target["w"], target["h"])
    head = line.get(which + "Head", "none")
    gap = (painted / 2 if frame else 0) if head == "none" else 0 if exact else (line["width"] + painted) / 2
    return _End(at, bound, loop, size, target.get("angle", 0) if target else 0, frame, exact, gap)


def _exit_distance(p: Point, d: Point, loop: Loop | None) -> float:
    if not loop or not _inside(p, loop):
        return 0
    t = _way_out(p, (p[0] + d[0] * 1e6, p[1] + d[1] * 1e6), loop)
    return 0 if t is None else t * 1e6


def _sign(v: float) -> int:
    return (v > 0) - (v < 0)


def _towards(dx: float, dy: float) -> Point:
    return (_sign(dx) or 1, 0) if abs(dx) >= abs(dy) else (0, _sign(dy) or 1)


def _is_middle(share: float) -> bool:
    return abs(share - 0.5) < 1e-6


def _side(fx: float, fy: float, size: tuple[float, float], angle: float) -> Point:
    """The side of a box, turned by `angle`, nearest to a place in it, on the board; of two as near the first in the order below. Halfway
    between two opposite sides, where the connection points are, the shares say it. A turned side counts as the one of an upright box it is
    closest to, and just between two as the one across."""
    w, h = (1, 1) if _is_middle(fx) or _is_middle(fy) else size
    far = [fx * w, (1 - fx) * w, fy * h, (1 - fy) * h]
    least = min(far)
    degrees = next(turn for turn, d in zip((0, 180, 90, 270), far) if d <= least + 1e-6) + angle
    level = degrees % 180
    nearest = 0 if level <= 45 + 1e-6 else 1 if level < 135 - 1e-6 else 2
    return ((-1, 0), (0, -1), (1, 0), (0, 1))[(2 * int(degrees // 180) + nearest) % 4]


def _leaving(end: _End, other: Point) -> Point | None:
    """The direction in which an elbow leaves the object the end sticks to."""
    if not end.bound:
        return None
    dx, dy = other[0] - end.at[0], other[1] - end.at[1]
    fx, fy = end.bound.get("fx", 0.5), end.bound.get("fy", 0.5)
    side = _side(fx, fy, end.size, end.angle)
    if end.frame and end.loop:
        return (-side[0], -side[1]) if _within(other, end.loop) else side
    if end.exact and end.loop and _within(other, end.loop):
        return _towards(dx, dy)
    if not (_is_middle(fx) and _is_middle(fy)):
        return side
    across, down = (_sign(dx) or 1, 0), (0, _sign(dy) or 1)
    return across if abs(dx) - _exit_distance(end.at, across, end.loop) >= abs(dy) - _exit_distance(end.at, down, end.loop) else down


def _solid(end: _End, other: Point) -> Loop | None:
    return None if end.frame or (end.exact and end.loop and _within(other, end.loop)) else end.loop


def _beyond(least: float, gap: float) -> float:
    return max(least, gap + 1 if gap else 0)


def _turns(points: Loop) -> Loop:
    """The points of an elbow without those in the middle of a straight run."""
    kept: Loop = []

    def same(a: float, b: float) -> bool:
        return abs(a - b) < 1e-6

    for p in points:
        if kept and same(kept[-1][0], p[0]) and same(kept[-1][1], p[1]):
            continue
        if len(kept) > 1 and any(same(kept[-2][i], kept[-1][i]) and same(kept[-1][i], p[i]) for i in (0, 1)):
            kept.pop()
        kept.append(p)
    return kept if len(kept) > 1 else [points[0], points[-1]]


def _elbow(line: Object, start: _End, end: _End) -> Loop:
    legs = line.get("legs")
    if legs:
        return _legged(legs, start, end)
    (x1, y1), (x2, y2) = start.at, end.at
    d1 = _leaving(start, end.at) or _towards(x2 - x1, y2 - y1)
    d2 = _leaving(end, start.at) or _towards(x1 - x2, y1 - y2)

    def turned(e: _End, d: Point, other: Point) -> Point:
        far = _exit_distance(e.at, d, _solid(e, other)) + _beyond(STUB, e.gap) if e.bound else 0
        return e.at[0] + d[0] * far, e.at[1] + d[1] * far

    a, b = turned(start, d1, end.at), turned(end, d2, start.at)
    bend = line.get("bend") or 0
    if d1[0] and d2[0]:
        middle = (a[0] + b[0]) / 2 + bend
        between = [(middle, a[1]), (middle, b[1])]
    elif d1[1] and d2[1]:
        middle = (a[1] + b[1]) / 2 + bend
        between = [(a[0], middle), (b[0], middle)]
    else:
        between = [(b[0], a[1])] if d1[0] else [(a[0], b[1])]
    way = _turns([start.at, a, *between, b, end.at])
    first, last = _Leaving(start, d1, a, _solid(start, end.at) if start.bound else None), _Leaving(end, d2, b, _solid(end, start.at) if end.bound else None)
    if bend or not _in_the_way(way, first, last):
        return way
    same = bool(start.bound and end.bound and start.bound["id"] == end.bound["id"])
    round_them = _way_round(first, last, same)
    return _turns(round_them) if round_them else way


class _Leaving(NamedTuple):
    """An end of an elbow, the direction it leaves in, where it may turn first, and the outline to go round."""

    end: _End
    d: Point
    stub: Point
    loop: Loop | None


def _in_the_way(way: Loop, first: _Leaving, last: _Leaving) -> bool:
    """Whether an elbow, from the outlines on, runs through an object it connects."""

    def drawn(points: Loop, e: _Leaving) -> Loop:
        if not e.loop:
            return points
        (ax, ay), (bx, by) = points[0], points[1]
        outwards = (bx - ax) * e.d[0] + (by - ay) * e.d[1] > 0
        if not outwards and (e.end.exact or _exit_distance(points[0], e.d, e.loop) < 1e-3):
            return points
        return _leaving_at(points, e.loop)

    points = drawn(drawn(way, first)[::-1], last)
    return any(e.loop and _runs_through(points, e.loop) for e in (first, last))


def _leaving_at(points: Loop, loop: Loop) -> Loop:
    """`points` from where they first leave `loop`, if they start inside it."""
    if _inside(points[0], loop):
        for i, (a, b) in enumerate(zip(points, points[1:])):
            t = _way_out(a, b, loop)
            if t is not None:
                return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), *points[i + 1 :]]
    return points


def _runs_through(way: Loop, loop: Loop) -> bool:
    """Whether the elbow along `way` runs through the inside of `loop`; along its edge is not through it."""
    deep = 1e-3
    x, y, w, h = box_around(loop)
    for a, b in zip(way, way[1:]):
        if not crosses([a, b], (x + deep, y + deep, w - 2 * deep, h - 2 * deep)):
            continue
        i = 0 if abs(b[0] - a[0]) >= abs(b[1] - a[1]) else 1
        line, low, high = a[1 - i], min(a[i], b[i]), max(a[i], b[i])
        cuts = [low, high]
        for p, q in zip(loop, [*loop[1:], loop[0]]):
            if (p[1 - i] > line) != (q[1 - i] > line):
                cut = p[i] + (line - p[1 - i]) / (q[1 - i] - p[1 - i]) * (q[i] - p[i])
                if low < cut < high:
                    cuts.append(cut)
        cuts.sort()
        for p, q in zip(cuts, cuts[1:]):
            middle = (p + q) / 2
            if q - p >= deep and all(_inside((middle, side) if i == 0 else (side, middle), loop) for side in (line - deep, line + deep)):
                return True
    return False


Area = tuple[list[float], list[float]]
"""From where to where something reaches across and down."""
SAME = 1e-6


def _enters(p: Point, q: Point, area: Area) -> bool:
    return all(max(p[i], q[i]) > area[i][0] + SAME and min(p[i], q[i]) < area[i][1] - SAME for i in (0, 1))


def _gap(i: int, p: Area, q: Area) -> float:
    return max(q[i][0] - p[i][1], p[i][0] - q[i][1])


class _Reached(NamedTuple):
    """A way as far as a crossing of the lines it may turn on."""

    at: tuple[int, int]
    turn: int
    length: float
    aside: int
    """How many of its segments do not run halfway between the boxes."""
    before: Any


def _is_better(p: _Reached, q: _Reached | None) -> bool:
    return q is None or p.length < q.length - 1e-3 or (p.length < q.length + 1e-3 and p.aside < q.aside)


def _way_round(start: _Leaving, end: _Leaving, same: bool) -> Loop | None:
    """The way that leaves both boxes outwards and runs through neither, None where there is no room: wayRound in
    web/src/engine/elbowWay.ts says which of several it is."""
    ends = (start, end)
    raw: list[Area] = []
    for e in ends:
        x, y, w, h = box_around(e.loop or [e.end.at, e.stub])
        raw.append(([x, x + w], [y, y + h]))
    gaps = [_gap(0, *raw), _gap(1, *raw)]
    if not same and start.loop and end.loop and max(gaps) < 0:
        return None
    margins = [_beyond(STUB, e.end.gap) if e.loop else 0 for e in ends]
    least = [_beyond(CLEARANCE, e.end.gap) if e.loop else 0 for e in ends]
    areas: list[Area] = [([x[0] - m, x[1] + m], [y[0] - m, y[1] + m]) for (x, y), m in zip(raw, margins)]
    i = 0 if gaps[0] >= gaps[1] else 1
    if not same and 0 <= gaps[i] < sum(margins):
        before = 0 if raw[0][i][1] <= raw[1][i][0] else 1
        for n, e in enumerate(ends):
            if e.loop:
                room = max(least[n], margins[n] * gaps[i] / sum(margins))
                areas[n][i][1 if n == before else 0] = raw[n][i][1] + room if n == before else raw[n][i][0] - room

    def first_turn(n: int) -> Point:
        e = ends[n]
        if not e.loop:
            return e.stub
        k = 0 if e.d[0] else 1
        at = list(e.end.at)
        at[k] = max(areas[n][k][1], at[k] + least[n]) if e.d[k] > 0 else min(areas[n][k][0], at[k] - least[n])
        return at[0], at[1]

    a, b = first_turn(0), first_turn(1)
    if not same and ((end.loop and _enters(start.end.at, a, areas[1])) or (start.loop and _enters(end.end.at, b, areas[0]))):
        return None
    blocks = [area for area, e in zip(areas, ends) if e.loop]

    def index(places: list[float], v: float) -> int:
        return next((n for n, place in enumerate(places) if abs(place - v) < SAME), -1)

    lines: list[list[float]] = []
    halfway: list[int] = []
    for k in (0, 1):
        middle = [(max(areas[0][k][0], areas[1][k][0]) + min(areas[0][k][1], areas[1][k][1])) / 2] if _gap(k, *areas) > SAME else []
        places: list[float] = []
        for v in [a[k], b[k], *(side for block in blocks for side in block[k]), *middle]:
            if index(places, v) < 0:
                places.append(v)
        lines.append(sorted(places))
        halfway.append(index(lines[k], middle[0]) if middle else -1)

    def place(at: tuple[int, int]) -> Point:
        return lines[0][at[0]], lines[1][at[1]]

    def run(reached: _Reached, turn: int, into: dict[tuple[int, int, int], _Reached]) -> None:
        k, sign = turn % 2, 1 if turn < 2 else -1
        aside = reached.aside + (reached.at[1 - k] != halfway[1 - k])
        first, at = place(reached.at), list(reached.at)
        while 0 <= at[k] + sign < len(lines[k]):
            here = place((at[0], at[1]))
            at[k] += sign
            there = place((at[0], at[1]))
            if any(_enters(here, there, block) for block in blocks):
                return
            key = (at[0], at[1], turn)
            longer = _Reached((at[0], at[1]), turn, reached.length + abs(there[0] - first[0]) + abs(there[1] - first[1]), aside, reached)
            if key not in done and _is_better(longer, into.get(key)):
                into[key] = longer

    def turn_of(d: Point) -> int:
        return [(1, 0), (0, 1), (-1, 0), (0, -1)].index((_sign(d[0]), _sign(d[1])))

    goal, arriving = (index(lines[0], b[0]), index(lines[1], b[1])), turn_of((-end.d[0], -end.d[1]))
    first = _Reached((index(lines[0], a[0]), index(lines[1], a[1])), turn_of(start.d), 0, 0, None)
    earlier: dict[tuple[int, int, int], _Reached] = {}
    now, done = {(*first.at, first.turn): first}, set()
    run(first, first.turn, now)
    for _ in range(8):
        best = now.get((*goal, arriving))
        for quarter in (1, 3):
            beside = earlier.get((*goal, (arriving + quarter) % 4))
            if beside and _is_better(beside._replace(aside=beside.aside + 1), best):
                best = beside
        if best:
            way = [end.end.at]
            while best:
                way.append(place(best.at))
                best = best.before
            return [*way, start.end.at][::-1]
        done |= set(now)
        further: dict[tuple[int, int, int], _Reached] = {}
        for key in sorted(now):
            for quarter in (1, 3):
                run(now[key], (now[key].turn + quarter) % 4, further)
        earlier, now = now, further
    return None


def _legged(legs: list[Object], start: _End, end: _End) -> Loop:
    def place(leg: Object) -> float:
        i = "xy".index(leg["axis"])
        return start.at[i] + leg["t"] * (end.at[i] - start.at[i]) + leg["d"]

    def from_end(e: _End, other: Point, leg: Object) -> tuple[Loop, float]:
        i, at, d = "xy".index(leg["axis"]), place(leg), _leaving(e, other)
        if d is None:
            return [e.at], at
        out = _exit_distance(e.at, d, _solid(e, other))
        if not d[i]:
            far = out + _beyond(STUB, e.gap)
            return [e.at, (e.at[0] + d[0] * far, e.at[1] + d[1] * far)], at
        nearest = e.at[i] + d[i] * (out + _beyond(CLEARANCE, e.gap))
        return [e.at], nearest if len(legs) > 1 and (at - nearest) * d[i] < 0 else at

    first, first_place = from_end(start, end.at, legs[0])
    last, last_place = from_end(end, start.at, legs[-1])
    points = list(first)
    at = list(points[-1])
    for n, leg in enumerate(legs):
        at["xy".index(leg["axis"])] = first_place if n == 0 else last_place if n == len(legs) - 1 else place(leg)
        points.append((at[0], at[1]))
    i = 1 - "xy".index(legs[-1]["axis"])
    at[i] = last[-1][i]
    return _turns([*points, (at[0], at[1]), *reversed(last)])


def _curve(nodes: Loop) -> Loop:
    """The smooth line through `nodes`: a centripetal Catmull-Rom spline."""
    first, last = nodes[0], nodes[-1]
    around = [(2 * first[0] - nodes[1][0], 2 * first[1] - nodes[1][1]), *nodes, (2 * last[0] - nodes[-2][0], 2 * last[1] - nodes[-2][1])]
    out = [first]
    for four in zip(around, around[1:], around[2:], around[3:]):
        knots = [0.0]
        for p, q in zip(four, four[1:]):
            knots.append(knots[-1] + max(math.sqrt(math.dist(p, q)), 1e-6))
        steps = max(8, min(64, math.ceil(math.dist(four[1], four[2]) / 6)))
        for i in range(1, steps):
            t = knots[1] + (knots[2] - knots[1]) * i / steps
            row = list(four)
            for size in (1, 2):
                # Of three points two, and of these one, between the outer knots of what they come from.
                row = [
                    tuple(p[k] + (q[k] - p[k]) * (t - knots[n]) / (knots[n + size] - knots[n]) for k in (0, 1))
                    for n, (p, q) in enumerate(zip(row, row[1:]))
                ]
            (a, b), share = row, (t - knots[1]) / (knots[2] - knots[1])
            out.append((a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share))
        out.append(four[2])
    return out


def _cut(points: Loop, end: _End) -> Loop:
    """`points` from where they leave the object at their first point, with room for the head."""
    if not end.bound or not end.loop or end.exact:
        return points
    if not end.frame:
        points = _leaving_at(points, end.loop)
    return _after(points, end.gap) if end.gap else points


class Way(NamedTuple):
    points: Loop
    start: _End
    end: _End


def way_of(line: Object, held: dict[str, Object]) -> Way:
    """The way of a connector as drawn, whose ends are in their place already."""
    start, end = _end(line, "start", (line["x1"], line["y1"]), held), _end(line, "end", (line["x2"], line["y2"]), held)
    (x1, y1), (x2, y2) = start.at, end.at
    route = line.get("route", "straight")
    if route == "elbow":
        points = _elbow(line, start, end)
    else:
        via = line.get("via")
        if via is None and route == "curve" and line.get("bend"):
            length = math.dist(start.at, end.at) or 1
            via = [{"t": 0.5, "dx": -line["bend"] * (y2 - y1) / length, "dy": line["bend"] * (x2 - x1) / length}]
        nodes = [start.at, *((x1 + v["t"] * (x2 - x1) + v["dx"], y1 + v["t"] * (y2 - y1) + v["dy"]) for v in via or []), end.at]
        points = _curve(nodes) if route == "curve" and len(nodes) > 2 else nodes
    return Way(_cut(_cut(points, start)[::-1], end)[::-1], start, end)


# --- the texts of a connector ------------------------------------------------------------------

LABEL_SIZE, WRAP, GAP, TAIL, STEP = 16, 12.5, 4, 12, 6


def _grown(box: Box, by: float) -> Box:
    return box[0] - by, box[1] - by, box[2] + 2 * by, box[3] + 2 * by


def overlap(a: Box, b: Box) -> bool:
    return a[0] < b[0] + b[2] and b[0] < a[0] + a[2] and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]


class _Labels:
    """Finds room for the texts of a connector as the app does."""

    def __init__(self, line: Object, way: Way):
        self.points, self.length, self.pad = way.points, _length(way.points), GAP + line["width"] / 2
        self.heads: list[float] = []
        """How far each head reaches along the line."""
        self.wings: list[Loop] = []
        for which, points in (("start", way.points), ("end", way.points[::-1])):
            long, back, side = _head(line.get(which + "Head", "none"), line["width"])
            self.heads.append(long)
            (x, y), (nx, ny) = points[0], points[1]
            far = math.dist(points[0], points[1]) or 1
            ux, uy = (nx - x) / far, (ny - y) / far
            wings = [(x + ux * back - sign * uy * side, y + uy * back + sign * ux * side) for sign in (1, -1)]
            self.wings += [[wings[0], (x, y), wings[1]]] if side else []
        self.loops = [e.loop for e in way[1:] if e.loop]
        self.solid = [e.loop for e in way[1:] if e.loop and not e.frame and not e.exact]

    def around(self, d: float, w: float, h: float) -> Box:
        x, y = _along(self.points, d)
        return x - w / 2, y - h / 2, w, h

    def in_line(self, wanted: float, w: float, h: float) -> Box | None:
        first, last = self.heads[0] + TAIL, self.length - self.heads[1] - TAIL
        if last <= first:
            return None
        back = self.points[::-1]
        ends = [_after(back, self.length - first)[::-1], _after(self.points, last)]

        def fits(d: float) -> bool:
            box = _grown(self.around(d, w, h), self.pad)
            return not any(crosses(end, box) for end in ends)

        if fits(wanted):
            return self.around(wanted, w, h)
        step = max(1, self.length / 60)
        for n in range(1, math.ceil(self.length / step)):
            for sign in (-1, 1):
                good = wanted + sign * n * step
                if not 0 <= good <= self.length or not fits(good):
                    continue
                bad = good - sign * step
                for _ in range(8):
                    middle = (good + bad) / 2
                    good, bad = (middle, bad) if fits(middle) else (good, middle)
                return self.around(good, w, h)
        return None

    def direction(self, d: float) -> Point:
        a, b = _along(self.points, max(0, d - 1)), _along(self.points, min(self.length, d + 1))
        far = math.dist(a, b)
        return ((b[0] - a[0]) / far, (b[1] - a[1]) / far) if far > 1e-9 else (1, 0)

    def beside(self, places: list[float], w: float, h: float, taken: list[Box]) -> Box:
        def is_free(box: Box) -> bool:
            middle = (box[0] + box[2] / 2, box[1] + box[3] / 2)
            return not (
                any(crosses(line, box) for line in [self.points, *self.wings]) or any(crosses(loop + loop[:1], box) for loop in self.loops)
                or any(_inside(middle, loop) for loop in self.solid) or any(overlap(box, other) for other in taken)
            )  # fmt: skip

        first = None
        for ring in range(3):
            for d in places:
                x, y = _along(self.points, d)
                ux, uy = self.direction(d)
                n = (-uy, ux) if -uy * 0.5 - ux > 0 else (uy, -ux)
                off = (abs(n[0]) * w + abs(n[1]) * h) / 2 + self.pad + ring * h
                for sign in (1, -1):
                    box = (x + sign * n[0] * off - w / 2, y + sign * n[1] * off - h / 2, w, h)
                    if is_free(box):
                        return box
                    first = first or box
        return first or self.around(0, w, h)

    def at_end(self, which: int, w: float, h: float) -> list[float]:
        ux, uy = self.direction(self.length if which else 0)
        d = min(self.length, self.heads[which] + (abs(ux) * w + abs(uy) * h) / 2 + GAP)
        out = [d]
        while d + STEP <= self.length / 2:
            d += STEP
            out.append(d)
        return [self.length - d for d in out] if which else out


def labels_of(line: Object, way: Way) -> dict[str, Placed]:
    """The texts of a connector where they lie, by the property that holds each."""
    laid: dict[str, Laid] = {}
    size = line.get("textSize", LABEL_SIZE)
    for key in ("text", "startText", "endText"):
        text = line.get(key)
        if not text:
            continue
        markdown = bool(line.get("markdown")) and not _only_marker(text)
        look = {"markdown": markdown, "cut": bool(line.get("cutCode"))}
        natural = lay_out(text, line.get("font"), size, WRAP * size, **look)
        # As wide as its widest line, and a little more, so that it does not wrap again.
        laid[key] = lay_out(text, line.get("font"), size, natural.w + 0.01, align="center", **look)._replace(w=natural.w)
    if not laid:
        return {}
    room = _Labels(line, way)
    out: dict[str, Placed] = {}
    boxes: list[Box] = []
    for key, text in laid.items():
        w, h = text.w, text.h
        if key == "text":
            wanted = line.get("textAt", 0.5) * room.length
            near = [wanted] + [d for n in range(1, math.ceil(room.length / STEP)) for d in (wanted - n * STEP, wanted + n * STEP) if 0 <= d <= room.length]
            box = room.in_line(wanted, w, h) or room.beside(near, w, h, [])
        else:
            box = room.beside(room.at_end(int(key == "endText"), w, h), w, h, [_grown(b, GAP) for b in boxes])
        boxes.append(box)
        out[key] = Placed(text, box[0], box[1])
    return out


def _only_marker(text: str) -> bool:
    """Whether a text is nothing but what starts a list item, such as "*" for many; it shows as typed."""
    mark = text.strip()
    return mark in ("-", "*", "+") or (mark[-1:] in (".", ")") and mark[:-1].isdigit())
