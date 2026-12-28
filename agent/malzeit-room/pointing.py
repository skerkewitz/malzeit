"""How the agent's pointer and its laser trail move while it points at something (room-agent spec, "How the agent
points"; ADR-6JDZVTSS): geometry and time. room.py sends what comes out of it."""

from __future__ import annotations

import math
from typing import Any, NamedTuple, Optional

from board import place_ends
from drawn import Box, Loop, Point, way_of
from objects import box_of, mistakes

SECONDS = 5.0
"""How long the pointer stays at each object."""
SHORTEST, LONGEST = 1.0, 30.0
TOGETHER = 100.0
"""The most seconds one command takes: many agents give a command two minutes."""
SEND_EVERY = 0.033
"""Seconds between two messages at least (SEND_INTERVAL in web/src/room/session.ts)."""
TRAVEL = 0.6
"""Seconds the pointer takes to an object."""
ROUND = 1.3
"""Seconds one way round takes."""
AGAIN = 2.8
"""Seconds from one round to the next. A point stays for 3 (HELD in web/src/engine/laser.ts), so the trail stays whole."""
SAMPLE = 0.008
"""Seconds between two points of a trail."""
KEPT = 3.9
"""The oldest point worth sending, in seconds: after 4 it is gone (HELD and FADE). It also keeps a message after a stall
below the 500 points that the server takes."""
WINDOW = 1400.0
"""How many pixels the longer side of somebody's window is taken for: only the part of the board it shows is known."""
MIDDLE = 0.75
"""The part of a view in which an object larger than it is pointed at: the bars lie along the edges."""

View = dict  # x, y, w and h, as a presence has them


class Target(NamedTuple):
    way: Loop
    """What the trail runs along; the pointer rests at its end."""
    closed: bool
    """Whether it ends where it began. Else the next round runs back."""
    unit: float
    """A pixel on the screen, in units of the board."""

    def seen_in(self, view: View) -> bool:
        if self.closed:
            xs, ys = zip(*self.way)
            x, y = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        else:
            x, y = along(self.way, 0.5)
        return view["x"] <= x <= view["x"] + view["w"] and view["y"] <= y <= view["y"] + view["h"]


def seconds_for(count: int, seconds: float) -> float:
    return count * (TRAVEL + seconds)


def along(way: Loop, share: float) -> Point:
    """The point after `share` of the length of `way`."""
    lengths = [math.dist(a, b) for a, b in zip(way, way[1:])]
    left = share * sum(lengths)
    for a, b, length in zip(way, way[1:], lengths):
        if length and left <= length:
            return a[0] + (b[0] - a[0]) * left / length, a[1] + (b[1] - a[1]) * left / length
        left -= length
    return way[-1]


def around(box: Box, margin: float) -> Loop:
    """A rounded rectangle `margin` outside `box`, clockwise from the middle of its bottom right corner."""
    x, y, w, h = box[0] - margin, box[1] - margin, box[2] + 2 * margin, box[3] + 2 * margin
    r = min(2 * margin, w / 2, h / 2)
    corners = [(x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180), (x + w - r, y + r, 270)]
    loop = [
        (cx + r * math.cos(math.radians(start + turn)), cy + r * math.sin(math.radians(start + turn)))
        for cx, cy, start in corners for turn in range(0, 91, 10)
    ]
    return loop[5:] + loop[:6]


def _shared(a: Box, b: Box) -> Optional[Box]:
    x, y = max(a[0], b[0]), max(a[1], b[1])
    w, h = min(a[0] + a[2], b[0] + b[2]) - x, min(a[1] + a[3], b[1] + b[3]) - y
    return (x, y, w, h) if w >= 0 and h >= 0 else None


def _box(view: View, part: float = 1.0) -> Box:
    w, h = view["w"] * part, view["h"] * part
    return view["x"] + (view["w"] - w) / 2, view["y"] + (view["h"] - h) / 2, w, h


def _longest_inside(way: Loop, box: Box) -> Loop:
    """The longest piece of `way` inside `box`, empty when there is none."""
    steps = 400
    runs: list[Loop] = [[]]
    for p in (along(way, i / steps) for i in range(steps + 1)):
        if box[0] <= p[0] <= box[0] + box[2] and box[1] <= p[1] <= box[1] + box[3]:
            runs[-1].append(p)
        elif runs[-1]:
            runs.append([])
    return max(runs, key=len)


def _unit(view: Optional[View]) -> float:
    return max(view["w"], view["h"]) / WINDOW if view else 1.0


def target_at(x: float, y: float, views: list[View]) -> Target:
    """The place `x`, `y`; `views` is what people see, whoever moved last at the end."""
    seeing = [v for v in views if _shared((x, y, 0, 0), _box(v))]
    unit = _unit((seeing or views or [None])[-1])
    return Target(around((x, y, 0, 0), 28 * unit), True, unit)


def target_of(obj: dict[str, Any], held: dict[str, dict[str, Any]], views: list[View]) -> Optional[Target]:
    """Where `obj`, one of `held`, is pointed at, or None when its place cannot be told."""
    line: Loop = []
    if obj.get("type") == "connector":
        obj = place_ends(obj, held)
        if mistakes(obj):
            return None
        line = list(way_of(obj, held).points)
        xs, ys = zip(*line)
        box: Optional[Box] = (min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys))
    else:
        box = box_of(obj)
    if box is None:
        return None
    seeing = [v for v in views if _shared(box, _box(v))]
    view = (seeing or views or [None])[-1]
    unit = _unit(view)
    if seeing and view and (box[2] > view["w"] or box[3] > view["h"]):
        middle = _box(view, MIDDLE)
        # Somebody can see no more of it than what lies along an edge of their window.
        box = _shared(box, middle) or _shared(box, _box(view)) or box
        if line:
            line = next((run for run in (_longest_inside(line, middle), _longest_inside(line, _box(view))) if len(run) > 1), line)
    return Target(line, False, unit) if line else Target(around(box, 12 * unit), True, unit)


def _eased(share: float) -> float:
    return share * share * (3 - 2 * share)


class Leg:
    """Pointing at one target. Times count in seconds from when the pointer sets out."""

    def __init__(self, target: Target, seconds: float, origin: Optional[Point] = None):
        self.target, self.seconds = target, seconds
        x, y = target.way[0]
        # The first time it comes in from the lower right, as a hand would.
        self.origin = origin or (x + 160 * target.unit, y + 120 * target.unit)
        self.length = TRAVEL + seconds

    def _hand(self, since: float) -> tuple[Point, bool]:
        """Where the trail is drawn `since` seconds after the pointer arrived, and whether it is drawn at all."""
        n = int(since / AGAIN)
        if n and n * AGAIN + min(ROUND, self.seconds) > self.seconds:
            return self.target.way[-1], False  # it would be cut off
        share = min(1.0, (since - n * AGAIN) / min(ROUND, self.seconds))
        back = n % 2 == 1 and not self.target.closed
        return along(self.target.way, 1 - _eased(share) if back else _eased(share)), share < 1

    def pointer(self, t: float) -> Point:
        since = t - TRAVEL
        if since >= 0:
            # It goes along the first time only: its name would cover the text again and again.
            return self._hand(since)[0] if since < ROUND else self.target.way[-1]
        (x, y), (to_x, to_y), share = self.origin, self.target.way[0], _eased(max(0.0, t) / TRAVEL)
        return x + (to_x - x) * share, y + (to_y - y) * share

    def trail(self, after: float, until: float) -> list[float]:
        """The points drawn after `after` and not after `until`, each with its age, as a message sent at `until` has them."""
        out: list[float] = []
        first = math.floor(max(after, until - KEPT, TRAVEL) / SAMPLE) + 1
        for k in range(first, math.floor(min(until, self.length) / SAMPLE) + 1):
            (x, y), drawn = self._hand(k * SAMPLE - TRAVEL)
            if drawn:
                out += [round(x, 2), round(y, 2), max(0, round((until - k * SAMPLE) * 1000))]
        return out
