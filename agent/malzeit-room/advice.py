"""What probably looks wrong on the board after a change of the agent (room-agent spec, "Warn of what probably looks
wrong"), and the sizes of texts that `read` and `change --try` tell. All of it rests on the estimates of measure.py,
so whatever could be right within their error is left out (ADR-6J145SFH).
"""

from __future__ import annotations

import math
from typing import Any, Iterable, Iterator, NamedTuple

from board import GEOMETRY, NOT_OBJECTS, PLACE, Step, holders, in_order, place_ends
from drawn import NOTE_SIZE, TEXT_SIZE, WRAP, Box, Loop, Way, box_around, corners_of, crosses, labels_of, outline, outline_width, overlap, room_in, text_area, text_in, text_margin, way_of
from measure import text_layout, text_size
from objects import mistakes, turned_loop

Object = dict[str, Any]

MOST = 10
"""How many warnings a change gets; the rest are counted."""
ERROR = 0.05
"""The share by which a text may be narrower than estimated: nearly all are nearer, as web/e2e/agent-measures.spec.ts
checks."""
SHRUNK = 0.75
"""A shape's text below this share of its set size is warned of."""
SMALL_NOTE = 12
"""A note's text has no set size; below this one it is warned of."""
NEAR = 4
"""Objects that cover each other by less, or stick out by less, only touch."""
CELL, MANY = 400, 100
"""The side of the squares that objects are looked up by, and how many an object is entered in at most."""
COUNTS = {
    *GEOMETRY, "shape", "radius", "text", "startText", "endText", "textAt", "textSize", "font", "weight", "letterSpacing", "markdown", "cutCode", "fit", "textAlign",
    "route", "via", "legs", "bend", "frame",
}  # fmt: skip
"""The properties that say where something is and how large its text: only a change of these is looked at."""
Shift = "tuple[float, float] | None"
STILL = (0.0, 0.0)
AREAS = ("shape", "note", "text", "mermaid", "image", "frame")


def estimate(obj: Object) -> dict[str, float] | None:
    """How large a text object is, or the size to which the text of a shape or note is shrunk; None when there is
    nothing to say."""
    if obj.get("type") not in ("text", "shape", "note") or mistakes(obj):
        return None
    if obj["type"] == "text":
        w, h = text_size(obj)
        return {"w": round(w, 1), "h": round(h, 1)}
    text = text_in(obj)
    if text is None or text.laid.size > 0.99 * _set_size(obj):
        return None
    return {"textSize": round(text.laid.size, 1)}


def _set_size(obj: Object) -> float:
    return NOTE_SIZE if obj["type"] == "note" else obj.get("textSize", TEXT_SIZE)


def only_moved(step: Step) -> bool:
    """Whether a change of an object is one of its place alone."""
    before, after = step.before, step.after
    return before is not None and after is not None and all(before.get(k) == after.get(k) for k in {**before, **after} if k not in PLACE)


def _shift(before: Object | None, after: Object, x: str = "x", y: str = "y") -> Shift:
    """How far an object, or the end of a connector at `x` and `y`, was moved; None when it is new or more of it
    changed than its place."""
    if before is None or any(before.get(k) != after.get(k) for k in COUNTS - PLACE):
        return None
    return round(after[x] - before.get(x, math.inf), 3), round(after[y] - before.get(y, math.inf), 3)


def _got_a_form(step: Step) -> bool:
    """Whether a change gave a shape a fill or an outline that had only its words before, so that it covers more."""
    before, after = step.before, step.after
    return before is not None and after is not None and not (mistakes(before) or mistakes(after)) and _is_bare(before) and not _is_bare(after)


def _not_drawn(obj: Object | None) -> list[str]:
    """What the look of a shape or a frame says and the board does not show, as it has no fill: None as its outline, a shadow
    and a gradient. A frame is white unless its fill is "none"."""
    if obj is None or obj.get("type") not in ("shape", "frame") or obj.get("fill", "none" if obj["type"] == "shape" else "") != "none" or mistakes(obj):
        return []
    lined = obj.get("outline") == "none" and (obj["type"] == "frame" or outline_width(obj) > 0)
    return [*(["outline"] if lined else []), *(key for key in ("shadow", "gradient") if key in obj)]


def _newly_not_drawn(step: Step) -> list[str]:
    before = _not_drawn(step.before)
    return [key for key in _not_drawn(step.after) if key not in before]


def warnings(board: list[Object], steps: list[Step], names: dict[str, str]) -> dict[str, Any]:
    """The warnings for `board` after `steps`, for the answer of a change. `names` has the agent's names by id."""
    counted = [s for s in steps if s.after is not None and (s.before is None or any(s.before.get(k) != s.after.get(k) for k in COUNTS) or _got_a_form(s))]
    missing = {s.id: keys for s in steps for keys in [_newly_not_drawn(s)] if keys}
    found: list[Warned] = []
    if counted or missing:
        look = _Look(board, counted, names)
        found = sorted([*look.all(), *look.without_a_fill(missing)], key=lambda w: -w.weight)
    out: dict[str, Any] = {"warnings": [w.text for w in found[:MOST]]}
    if len(found) > MOST:
        out["more_warnings"] = len(found) - MOST
    return out


class Warned(NamedTuple):
    weight: float
    """From 0 to 1, the worst highest."""
    text: str


class _Grid:
    """Finds the boxes near a box without looking at all of them."""

    def __init__(self) -> None:
        self.cells: dict[tuple[int, int], list[str]] = {}
        self.large: list[str] = []
        self.boxes: dict[str, Box] = {}

    @staticmethod
    def cells_of(box: Box) -> list[tuple[int, int]] | None:
        left, top = math.floor(box[0] / CELL), math.floor(box[1] / CELL)
        right, bottom = math.floor((box[0] + box[2]) / CELL), math.floor((box[1] + box[3]) / CELL)
        if (right - left + 1) * (bottom - top + 1) > MANY:
            return None
        return [(x, y) for x in range(left, right + 1) for y in range(top, bottom + 1)]

    def add(self, name: str, box: Box) -> None:
        self.boxes[name] = box
        cells = self.cells_of(box)
        if cells is None:
            self.large.append(name)
        for cell in cells or []:
            self.cells.setdefault(cell, []).append(name)

    def near(self, box: Box) -> list[str]:
        cells = self.cells_of(box)
        found: Iterable[str] = self.boxes if cells is None else {*self.large, *(n for cell in cells for n in self.cells.get(cell, []))}
        return [n for n in found if overlap(self.boxes[n], box)]


class _Look:
    def __init__(self, board: list[Object], steps: list[Step], names: dict[str, str]):
        self.board, self.names = board, names
        self.held = {o["id"]: o for o in board if o.get("type") not in NOT_OBJECTS and not mistakes(o)}
        self.at = {i: n for n, i in enumerate(self.held)}
        """The place of each object in the board's list, in which the warnings of one weight stand."""
        self.frames = holders(board)
        self.loops: dict[str, Loop] = {}
        """What each object covers for certain, as a polygon without dents."""
        self.areas, self.lines, self.reach = _Grid(), _Grid(), _Grid()
        """The objects with an area, the ways of the connectors, and these with room for their texts."""
        self.ways: dict[str, Way] = {}
        self.written: dict[str, list[Box]] = {}
        self.places: dict[str, int] | None = None
        for i, obj in self.held.items():
            if obj["type"] == "connector":
                self.add_connector(i, obj)
            elif obj["type"] in AREAS:
                loop = _covered(obj)
                if loop:
                    self.loops[i] = loop
                    box = (obj["x"], obj["y"], obj["w"], obj["h"]) if obj["type"] != "text" and not _is_bare(obj) else None
                    if box is None or obj.get("angle"):
                        box = box_around(loop)
                    elif obj.get("smooth"):
                        # Its curves can run out of the box.
                        box = box_around([*corners_of(box), *loop])
                    self.areas.add(i, box)
        self.shifts: dict[str, Shift] = {}
        """How far the change moved each object that it did not leave where it was; None for what is new or otherwise
        different. Two that were moved alike, as a frame moves what it holds, are to each other as before."""
        before = {s.id: s.before for s in steps}
        for i in before.keys() & self.loops.keys():
            self.shifts[i] = _shift(before[i], self.held[i])
        for i in self.ways:
            self.shifts[i] = self.shift_of_line(self.held[i], before.get(i, self.held[i]))
        self.changed = {i for i, shift in self.shifts.items() if shift != STILL}
        self.formed = {s.id for s in steps if _got_a_form(s)} & self.loops.keys()
        """The shapes that had only their words before: what they cover is new, wherever they are."""

    def shift_of_line(self, line: Object, before: Object | None) -> Shift:
        """A connector goes along with what its ends stick to."""
        ends = []
        for end, x, y in (("start", "x1", "y1"), ("end", "x2", "y2")):
            own, to = _shift(before, line, x, y), line.get(end, {}).get("id")
            ends.append(self.shifts.get(to, STILL) if own is not None and to in self.held else own)
        return ends[0] if ends[0] == ends[1] else None

    def as_before(self, i: str, j: str) -> bool:
        """Whether the change left two objects to each other as they were, so that nothing new is to be said of them."""
        shift = self.shifts.get(i, STILL)
        return shift is not None and shift == self.shifts.get(j, STILL)

    def covers_as_before(self, i: str, j: str) -> bool:
        """The same, for what they cover of each other."""
        return self.as_before(i, j) and i not in self.formed and j not in self.formed

    def add_connector(self, i: str, obj: Object) -> None:
        line = self.held[i] = place_ends(obj, self.held)
        way = self.ways[i] = way_of(line, self.held)
        x, y, w, h = box_around(way.points)
        # No thinner than a hair, or nothing overlaps it.
        self.lines.add(i, (x - 0.5, y - 0.5, w + 1, h + 1))
        if line.get("text") or line.get("startText") or line.get("endText"):
            room = (WRAP + 4) * line.get("textSize", 16)
            self.reach.add(i, (x - room, y - room, w + 2 * room, h + 2 * room))

    def all(self) -> list[Warned]:
        return [*self.badly_set(), *self.out_of_frames(), *self.covering(), *self.run_through()]

    # --- names -----------------------------------------------------------------------------

    def called(self, i: str) -> str:
        """An object by the agent's name for it, or by what it is, the start of its id and its words."""
        if i in self.names:
            return '"%s"' % self.names[i]
        obj = self.held[i]
        kind = obj["type"]
        if kind == "connector" and all(obj.get(end, {}).get("id") in self.held for end in ("start", "end")):
            ends = [obj[end]["id"] for end in ("start", "end")]
            words = "from %s to %s" % tuple('"%s"' % self.names[e] if e in self.names else e[:8] for e in ends)
        else:
            words = " ".join(str(obj.get("name") or obj.get("text") or "").split())
            words = '"%s"' % (words if len(words) <= 24 else words[:23].rstrip() + "…") if words else ""
        return "the %s %s%s" % ("diagram" if kind == "mermaid" else kind, i[:8], " (%s)" % words if words else "")

    # --- looks that do not count -------------------------------------------------------------

    def without_a_fill(self, missing: dict[str, list[str]]) -> Iterator[Warned]:
        """What `missing` says of each object that is not drawn as it was asked for, in one line."""
        for i in sorted(missing, key=self.at.__getitem__):
            obj, name = self.held[i], self.called(i)
            others = " and ".join("its " + key for key in missing[i] if key != "outline")
            if "outline" not in missing[i]:
                yield Warned(0.4, "%s is drawn without %s, as it has no fill: give it one" % (name, others))
                continue
            line = "its line" if obj["type"] == "frame" else "a solid outline"
            lacks = "no fill" if obj["type"] == "frame" or obj["shape"] == "arc" else "neither a fill nor a text"
            advice = "give it a fill" if obj["type"] == "frame" else "give it a fill, or leave it out"
            yield Warned(0.75, '%s is drawn with %s despite "outline": "none"%s, as it has %s: %s' % (name, line, " and without " + others if others else "", lacks, advice))

    # --- texts in shapes and notes -----------------------------------------------------------

    def badly_set(self) -> Iterator[Warned]:
        for i in sorted(self.changed, key=self.at.__getitem__):
            obj = self.held[i]
            text = text_in(obj) if obj["type"] in ("shape", "note") and self.shifts[i] is None else None
            if text is None:
                continue
            at_best = text_in(obj, ERROR) or text
            if obj["type"] == "note" or obj.get("fit", "shrink") == "shrink":
                size, least = _set_size(obj), SMALL_NOTE if obj["type"] == "note" else SHRUNK * _set_size(obj)
                if at_best.laid.size < least:
                    from_size = "" if obj["type"] == "note" else " from %g" % size
                    yield Warned(1 - 0.5 * text.laid.size / least, "the text of %s is shrunk%s to about %.0f: give it more room or fewer words" % (self.called(i), from_size, text.laid.size))
                continue
            area = text_area(obj)
            if area and at_best.laid.h > area[3] + 2 * text_margin(obj) + NEAR:
                more = text.laid.h - area[3]
                yield Warned(0.7 + 0.3 * more / text.laid.h, "the text of %s runs out of it: it needs about %.0f more height" % (self.called(i), more))

    # --- objects on objects --------------------------------------------------------------------

    def out_of_frames(self) -> Iterator[Warned]:
        """What is not inside the frame that holds it, in one line for each frame."""
        out: dict[str, list[tuple[float, str]]] = {}
        for i in self.loops:
            frame = self.frames.get(i)
            if frame not in self.loops or self.covers_as_before(i, frame):
                continue
            (x, y, w, h), (fx, fy, fw, fh) = self.areas.boxes[i], self.areas.boxes[frame]
            by = max(fx - x, fy - y, x + w - fx - fw, y + h - fy - fh)
            if by > NEAR:
                out.setdefault(frame, []).append((by, i))
        for frame, found in out.items():
            by, i = max(found)
            if len(found) == 1:
                yield Warned(0.8, "%s runs out of its frame %s by about %.0f" % (self.called(i), self.called(frame), by))
            else:
                yield Warned(0.9, "%d objects run out of their frame %s, %s the furthest, by about %.0f" % (len(found), self.called(frame), self.called(i), by))

    def covering(self) -> Iterator[Warned]:
        """Objects that cover a part of each other and lie neither in one another nor in a group together."""
        pairs: dict[tuple[str, str], tuple[float, float, float]] = {}
        partners: dict[str, list[str]] = {}
        for i in (self.changed | self.formed) & self.loops.keys():
            if _has_gaps(self.held[i]):
                continue
            for j in self.areas.near(self.areas.boxes[i]):
                pair = (i, j) if self.at[i] < self.at[j] else (j, i)
                if i == j or pair in pairs or self.covers_as_before(i, j) or self.belong(i, j) or _has_gaps(self.held[j]):
                    continue
                a, b = self.areas.boxes[i], self.areas.boxes[j]
                w, h = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]), min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
                if min(w, h) <= NEAR or _lies_in(a, b) or _lies_in(b, a) or _depth(self.loops[i], self.loops[j]) <= NEAR:
                    continue
                pairs[pair] = (w * h / min(a[2] * a[3], b[2] * b[3]), w, h)
                partners.setdefault(i, []).append(j)
                partners.setdefault(j, []).append(i)
        told: set[tuple[str, str]] = set()
        for (i, j), (share, w, h) in sorted(pairs.items(), key=lambda p: (-p[1][0], self.at[p[0][0]], self.at[p[0][1]])):
            # What lies in an object goes along with it, and a group counts once.
            groups = tuple(sorted((self.held[n].get("groups") or [n])[-1] for n in (i, j)))
            if groups in told or self.goes_along(i, partners[j]) or self.goes_along(j, partners[i]):
                continue
            told.add(groups)
            yield Warned(0.3 + 0.5 * min(1, share), "%s and %s partly cover each other, by about %.0f x %.0f" % (self.called(i), self.called(j), w, h))

    def belong(self, i: str, j: str) -> bool:
        """Whether two objects are in one group, or one is a frame that holds the other: that is told apart."""
        if set(self.held[i].get("groups") or ()) & set(self.held[j].get("groups") or ()):
            return True
        for inner, outer in ((i, j), (j, i)):
            at = self.frames.get(inner)
            while at is not None:
                if at == outer:
                    return True
                at = self.frames.get(at)
        return False

    def goes_along(self, i: str, others: list[str]) -> bool:
        """Whether `i` lies in one of `others`, which cover the same object."""
        mine = self.areas.boxes[i]
        return any(o != i and _lies_in(mine, self.areas.boxes[o]) and not _lies_in(self.areas.boxes[o], mine) for o in others)

    # --- connectors through texts ------------------------------------------------------------------

    def run_through(self) -> Iterator[Warned]:
        pairs = set()
        for i in self.changed & self.ways.keys():
            box = self.lines.boxes[i]
            pairs |= {(i, j) for j in [*self.areas.near(box), *self.reach.near(box)]}
        for j in self.changed:
            box = self.reach.boxes.get(j) or self.areas.boxes.get(j)
            if box:
                pairs |= {(i, j) for i in self.lines.near(box)}
        for i, j in sorted(pairs, key=lambda p: (self.at[p[0]], self.at[p[1]])):
            line = self.held[i]
            if i == j or any(line.get(end, {}).get("id") == j for end in ("start", "end")) or self.as_before(i, j) or self.belong(i, j):
                continue
            # Compared as the object is before it turns, where its lines are level.
            way = turned_loop(self.ways[i].points, self.held[j], back=True)
            if any(crosses(way, box) and not self.behind(i, box_around(turned_loop(corners_of(box), self.held[j]))) for box in self.words(j)):
                yield Warned(0.65, "%s runs through the text of %s" % (self.called(i), self.called(j)))

    def words(self, i: str) -> list[Box]:
        """Where the lines of text of an object are for certain, before it turns: a little inside of where they are estimated."""
        if i not in self.written:
            obj = self.held[i]
            if obj["type"] == "text":
                lines = [(obj["x"] + line.x, obj["y"] + line.top, line.w, line.h) for line in text_layout(obj).lines]
            elif obj["type"] == "connector":
                lines = [box for text in labels_of(obj, self.ways[i]).values() for box in text.lines()]
            else:
                text = text_in(obj) if obj["type"] in ("shape", "note") else None
                lines = text.lines() if text else []
            self.written[i] = [(x + ERROR * w, y + 0.25 * h, w * (1 - 2 * ERROR), 0.5 * h) for x, y, w, h in lines if w > 0]
        return self.written[i]

    def behind(self, line: str, box: Box) -> bool:
        """Whether something without holes lies between the connector `line` and the text at `box`."""
        if self.places is None:
            self.places = {o["id"]: n for n, o in enumerate(in_order(self.board))}
        return any(self.places[i] > self.places[line] and _is_opaque(self.held[i]) and _lies_in(box, self.areas.boxes[i]) for i in self.areas.near(box))


# --- geometry ------------------------------------------------------------------------------------


def _is_opaque(obj: Object) -> bool:
    paper = obj["color"] if obj["type"] == "note" else obj.get("fill") if obj["type"] == "shape" else None
    if paper is None:
        return False
    # A gradient is as see-through as any of its colours.
    papers = [paper] + ([color for _, color in obj["gradient"]["stops"]] if obj["type"] == "shape" and "gradient" in obj else [])
    return all(len(p) == 7 or p[7:].lower() == "ff" for p in papers)


def _is_bare(obj: Object) -> bool:
    """Whether nothing is seen of a shape but its words, as of a label: it has neither a fill nor an outline. A shadow
    is not drawn without a fill, and one without words too is drawn with its outline all the same (ADR-6J3V3P0S)."""
    return obj["type"] == "shape" and not obj.keys() & {"fill", "gradient"} and outline_width(obj) == 0


def _around_words(lines: list[Box], size: float) -> Box:
    """The box around lines of text without the air above and below, which letters leave free in their line."""
    x, y, w, h = box_around([p for line in lines for p in corners_of(line)])
    air = 0.15 * size
    return x, y + air, w, h - 2 * air


def _covered(obj: Object) -> Loop | None:
    """What an object covers for certain, None when its form is not known."""
    if obj["type"] == "text":
        lines = [line for line in text_layout(obj).lines if line.w > 0]
        if not lines:
            return None
        x, y, w, h = _around_words(lines, obj["size"])
        return turned_loop(corners_of((obj["x"] + x, obj["y"] + y, w * (1 - ERROR), h)), obj)
    loop = outline(obj)
    if loop is None or obj["w"] <= 0 or obj["h"] <= 0:
        return None
    if _is_bare(obj):
        text = text_in(obj)
        if text is None or not text.lines():
            return None
        x, y, w, h = _around_words(text.lines(), text.laid.size)
        # Of words that run out of their shape only the part in it: the rest has a warning of its own.
        top, bottom = max(y, obj["y"]), min(y + h, obj["y"] + obj["h"])
        return turned_loop(corners_of((x + ERROR * w, top, w * (1 - 2 * ERROR), bottom - top)), obj) if bottom > top else None
    hull = _hull(loop)
    if obj.get("shape") == "polygon" and _size(loop) < 0.95 * _size(hull):
        # A polygon with dents covers less than what is around it.
        room = room_in(obj)
        return turned_loop(corners_of(room), obj) if room else None
    return hull


def _has_gaps(obj: Object) -> bool:
    """Whether `obj` is an arc that leaves much of its form empty, such as a line or half a pie: what lies there is seldom
    covered."""
    if obj.get("shape") != "arc":
        return False
    loop = outline(obj) or []
    return _size(loop) < 0.95 * _size(_hull(loop))


def _lies_in(a: Box, b: Box) -> bool:
    return a[0] >= b[0] - NEAR and a[1] >= b[1] - NEAR and a[0] + a[2] <= b[0] + b[2] + NEAR and a[1] + a[3] <= b[1] + b[3] + NEAR


def _size(loop: Loop) -> float:
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1]))) / 2


def _hull(points: Loop) -> Loop:
    """The polygon without dents around `points`."""
    ordered = sorted(set(points))
    out: Loop = []
    for way in (ordered, ordered[::-1]):
        side: Loop = []
        for p in way:
            while len(side) > 1 and (side[-1][0] - side[-2][0]) * (p[1] - side[-2][1]) <= (side[-1][1] - side[-2][1]) * (p[0] - side[-2][0]):
                side.pop()
            side.append(p)
        out += side[:-1]
    return out


def _depth(a: Loop, b: Loop) -> float:
    """How far one of two polygons without dents has to move to be clear of the other, 0 when they are."""
    best = math.inf
    for loop in (a, b):
        for p, q in zip(loop, loop[1:] + loop[:1]):
            far = math.dist(p, q)
            if far < 1e-9:
                continue
            nx, ny = (q[1] - p[1]) / far, (p[0] - q[0]) / far
            on_a, on_b = [x * nx + y * ny for x, y in a], [x * nx + y * ny for x, y in b]
            best = min(best, max(on_a) - min(on_b), max(on_b) - min(on_a))
            if best <= 0:
                return 0
    return best
