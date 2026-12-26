"""What an object on the board may hold. objects.json says it for each type; this file reads it.

The app has the same rules in web/src/engine/objects/. The server takes nearly anything, and a
browser leaves out what it cannot draw without a word, so a mistake has to be found here, before
it is sent. testdata/objects/ holds cases both sides are tested with.
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any, Callable

from measure import text_size

RULES = json.loads((Path(__file__).resolve().parent / "objects.json").read_text(encoding="utf-8"))
VERSION: int = RULES["version"]
"""The file format these rules are of. A room is told it, as a browser tells its own (ADR-6HR66APX)."""
TYPES: dict[str, Any] = RULES["types"]
WORDS: dict[str, list[str]] = RULES["words"]
COLOURS: dict[str, dict[str, str]] = RULES["colours"]
LIMITS: dict[str, float] = RULES["limits"]

COLOUR = re.compile(r"#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?")
"""Any colour, with or without an opacity (ADR-6HYDD9RB)."""
OPAQUE = re.compile(r"#[0-9a-fA-F]{6}(?:[fF]{2})?")
NAMED: dict[str, dict[str, str]] = {
    "line": {**COLOURS["line"], **{name: value for name, value in COLOURS["note"].items() if name not in COLOURS["line"]}},
    "note": {**COLOURS["note"], **{name: value for name, value in COLOURS["line"].items() if name not in COLOURS["note"]}},
}
"""The value of every colour name, by what gets the colour: blue, green and orange are strong for a line
and light for a note, and every other name is the same colour everywhere (room-agent spec, "Colours by their names")."""
NAMED["fill"] = NAMED["note"]
"""A fill has the light ones too, so that its text can be read."""
NAMED["fill-or-none"] = {**NAMED["fill"], "none": "none"}
"""A frame without a fill says so, as one that says nothing is white (web/src/engine/frameLook.ts)."""
NAMED["highlight"] = {**NAMED["note"], **COLOURS["highlight"]}
"""A stroke of the highlighter has colours of its own (web/src/engine/palette.ts)."""
PICTURE = re.compile(r"sha256-[0-9a-f]{64}")

DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
MAX_SAFE = 2**53 - 1

MIDDLE = "a0"
"""Where the objects without an order key stand among the keys (web/src/engine/order.ts)."""
FLOOR = "B" + "0" * 25
"""The keys below this one put an object behind the frames beside it (web/src/engine/order.ts)."""


# --- strokes: rooms and files hold their points as compact text (ADR-6HRH9JCS) ---------------


def decode_points(text: str) -> list[float] | None:
    """The points of a stroke's compact text, or None when it is none (web/src/engine/strokes.ts)."""
    tenths: list[int] = []
    value = shift = 0
    for c in text:
        digit = DIGITS.find(c)
        if digit < 0 or shift >= 55:
            return None
        value |= (digit & 31) << shift
        shift += 5
        if digit & 32:
            continue
        step = -((value + 1) >> 1) if value & 1 else value >> 1
        at = tenths[-2] + step if len(tenths) >= 2 else step
        if abs(at) > MAX_SAFE:
            return None
        tenths.append(at)
        value = shift = 0
    if shift or len(tenths) % 2:
        return None
    return [t / 10 for t in tenths]


def encode_points(points: list[float]) -> str:
    """The compact text of a stroke's points, on the tenth of a unit."""
    tenths = [math.floor(v * 10 + 0.5) for v in points]
    out = []
    for i, at in enumerate(tenths):
        step = at - tenths[i - 2] if i >= 2 else at
        value = -2 * step - 1 if step < 0 else 2 * step
        while value > 31:
            out.append(DIGITS[value & 31 | 32])
            value >>= 5
        out.append(DIGITS[value])
    return "".join(out)


# --- the checks ----------------------------------------------------------------------------


def is_number(v: Any) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def is_whole(v: Any) -> bool:
    return is_number(v) and v == int(v)


def between(v: Any, low: float, high: float) -> bool:
    return is_number(v) and low <= v <= high


def length(text: str) -> int:
    """How long a browser counts `text`: a character beyond the first 65,536 is two."""
    return len(text) + sum(c > "\uffff" for c in text)


def has_numbers(v: Any, keys: str) -> bool:
    return isinstance(v, dict) and all(is_number(v.get(k)) for k in keys.split())


def _is_end(v: Any) -> bool:
    if not has_numbers(v, "fx fy") or not isinstance(v.get("id"), str) or v.get("exact", True) is not True:
        return False
    return set(v) <= {"id", "fx", "fy", "exact"}


def _is_via(v: Any) -> bool:
    if not isinstance(v, list) or len(v) > LIMITS["via"] or not all(has_numbers(p, "t dx dy") for p in v):
        return False
    shares = [p["t"] for p in v]
    return all(0 < t < 1 for t in shares) and shares == sorted(shares)


def _are_legs(v: Any) -> bool:
    if not isinstance(v, list) or len(v) > LIMITS["legs"] or not all(has_numbers(leg, "t d") and between(leg["t"], 0, 1) for leg in v):
        return False
    axes = [leg.get("axis") for leg in v]
    return all(a in ("x", "y") for a in axes) and all(axes[i] != axes[i + 1] for i in range(len(axes) - 1))


def _is_radius(v: Any) -> bool:
    return between(v, 0, LIMITS["radius"])


def _are_corners(v: Any) -> bool:
    return _is_radius(v) or (isinstance(v, list) and len(v) == 4 and all(map(_is_radius, v)))


def _is_polygon(v: Any) -> bool:
    if not isinstance(v, list) or not 3 <= len(v) <= LIMITS["polygon"]:
        return False
    return all(isinstance(c, list) and len(c) == 2 and all(between(at, 0, 1) for at in c) for c in v)


def _are_smooth(v: Any) -> bool:
    if not isinstance(v, list) or not all(between(i, 0, LIMITS["polygon"] - 1) and i == int(i) for i in v):
        return False
    return all(a < b for a, b in zip(v, v[1:]))


def _is_gradient(v: Any) -> bool:
    if not isinstance(v, dict) or set(v) != {"kind", "from", "to", "stops"} or v["kind"] not in WORDS["gradient"]:
        return False
    most = LIMITS["gradient"]
    if not all(isinstance(at, list) and len(at) == 2 and all(between(share, -most, most) for share in at) for at in (v["from"], v["to"])):
        return False
    stops = v["stops"]
    if v["from"] == v["to"] or not isinstance(stops, list) or len(stops) != 1 or not isinstance(stops[0], list) or len(stops[0]) != 2:
        return False
    return is_number(stops[0][0]) and stops[0][0] == 1 and _is_colour(stops[0][1])


def _are_points(v: Any) -> bool:
    if isinstance(v, str):
        v = decode_points(v)
    return isinstance(v, list) and len(v) >= 2 and len(v) % 2 == 0 and all(map(is_number, v))


def _are_groups(v: Any) -> bool:
    if not isinstance(v, list) or len(v) > LIMITS["groups"]:
        return False
    return all(isinstance(g, str) and 0 < length(g) <= 100 for g in v) and len(set(v)) == len(v)


def _are_shares(v: Any) -> bool:
    return isinstance(v, dict) and all(between(share, 0, 1) for share in v.values())


def _is_order(v: Any) -> bool:
    """An order key: a whole number, whose first letter says how long it is, and a fraction."""
    if not isinstance(v, str) or len(v) > 1000 or not re.fullmatch(r"[A-Za-z][0-9A-Za-z]+", v):
        return False
    whole = ord(v[0]) - ord("a") + 2 if v[0] >= "a" else ord("Z") - ord(v[0]) + 2
    return len(v) >= whole and not (len(v) > whole and v.endswith("0")) and v not in (MIDDLE, "A" + "0" * 26)


def _is_colour(v: Any) -> bool:
    return isinstance(v, str) and COLOUR.fullmatch(v) is not None


def _is_shadow(v: Any) -> bool:
    if isinstance(v, str):
        return v in WORDS["shadow"]
    if not has_numbers(v, "x y blur") or not set(v) <= {"x", "y", "blur", "color", "inside"} or v.get("inside", True) is not True:
        return False
    most = LIMITS["shadow-offset"]
    return _is_colour(v.get("color")) and all(between(v[k], -most, most) for k in "xy") and between(v["blur"], 0, LIMITS["shadow-blur"])


def _is_grid(v: Any) -> bool:
    if not isinstance(v, dict) or not between(v.get("opacity"), 0, 1):
        return False
    if not isinstance(v.get("color"), str) or OPAQUE.fullmatch(v["color"]) is None:
        return False
    if not isinstance(v.get("hidden", False), bool):
        return False
    if v.get("kind") == "squares":
        return between(v.get("step"), 1, LIMITS["step"])
    most = LIMITS["length"]
    return (
        v.get("kind") in ("columns", "rows") and v.get("align") in WORDS["grid-align"]
        and is_whole(v.get("count")) and between(v["count"], 1, LIMITS["bands"])
        and between(v.get("size"), 1, most) and all(between(v.get(k), 0, most) for k in ("gutter", "margin", "offset"))
    )


def _are_grids(v: Any) -> bool:
    return isinstance(v, list) and len(v) <= LIMITS["grids"] and all(map(_is_grid, v))


Check = Callable[[Any], bool]
KINDS: dict[str, tuple[Check, str]] = {
    "number": (is_number, "a number"),
    "from 0": (lambda v: is_number(v) and v >= 0, "a number from 0"),
    "above 0": (lambda v: is_number(v) and v > 0, "a number above 0"),
    "share": (lambda v: between(v, 0, 1), "a number from 0 to 1"),
    "letter spacing": (lambda v: between(v, LIMITS["letter-spacing-least"], LIMITS["letter-spacing"]), "a number from %s to %s, a share of the text size" % (LIMITS["letter-spacing-least"], LIMITS["letter-spacing"])),
    "angle": (lambda v: between(v, 0, 360) and v < 360, "a number from 0 to below 360, in degrees clockwise"),
    "clock": (lambda v: is_number(v) and 0 <= v < 360, "an angle in degrees from the top, clockwise, from 0 to below 360"),
    "hole": (lambda v: is_number(v) and 0 <= v < 1, "a share of the radius from 0 to below 1"),
    "switch": (lambda v: isinstance(v, bool), "true or false"),
    "on": (lambda v: v is True, "true, or null for off"),
    "id": (lambda v: isinstance(v, str) and v != "", "the id of a frame"),
    "picture": (lambda v: isinstance(v, str) and PICTURE.fullmatch(v) is not None, "the picture of an image on the board"),
    "crop": (lambda v: has_numbers(v, "x y w h") and v["w"] > 0 and v["h"] > 0, "{x, y, w, h}"),
    "end": (_is_end, "an object's id, {id}, or {id, fx, fy}; with \"exact\": true the line ends at that place inside the object"),
    "via": (_is_via, "a list of at most %d {t, dx, dy} in the order of t, each t between 0 and 1" % LIMITS["via"]),
    "legs": (_are_legs, "a list of at most %d {axis, t, d} whose axes x and y take turns" % LIMITS["legs"]),
    "corners": (_are_corners, "a number from 0 to %d, or four of them" % LIMITS["radius"]),
    "polygon": (_is_polygon, "a list of 3 to %d corners [x, y], as shares of the box from 0 to 1" % LIMITS["polygon"]),
    "shadow": (
        _is_shadow,
        '"raised", "sunken" or {"x", "y", "blur", "color"}, x and y from -%d to %d, blur from 0 to %d, color one of %s, #rrggbb or #rrggbbaa,'
        ' and with "inside": true on the shape instead of around it' % (LIMITS["shadow-offset"], LIMITS["shadow-offset"], LIMITS["shadow-blur"], ", ".join(NAMED["line"])),
    ),
    "smooth": (_are_smooth, "a list of the places in corners of the smooth ones, counted from 0 and in ascending order, as [0, 2]"),
    "gradient": (
        _is_gradient,
        '{"kind": "linear" or "radial", "from": [x, y], "to": [x, y], "stops": [[1, colour]]}, with two different places as shares of the box'
        " from -%d to %d and one colour, which it ends with, as a name a fill can have, #rrggbb or #rrggbbaa" % (LIMITS["gradient"], LIMITS["gradient"]),
    ),
    "points": (_are_points, "a flat list x0, y0, x1, y1, ..."),
    "groups": (_are_groups, "a list of different names, the innermost group first"),
    "shares": (_are_shares, "a number from 0 to 1 for each group by its name, as {\"panel\": 0.4}"),
    "order": (_is_order, "an order key; leave it out to lie on top"),
    "grids": (_are_grids, "a list of layout grids; copy one from a frame that has it, and give its color as one of %s, or #rrggbb" % ", ".join(NAMED["line"])),
}


def _rule(kind: str) -> tuple[Check, str]:
    """The check of a kind of value objects.json names, and what it allows in words."""
    if kind in KINDS:
        return KINDS[kind]
    family, _, which = kind.partition(" ")
    if family == "word":
        return (lambda v: isinstance(v, str) and v in WORDS[which]), "one of " + ", ".join(WORDS[which])
    if family == "colour":
        return (lambda v: _is_colour(v) or (v == "none" and v in NAMED[which])), "one of %s, or #rrggbb or #rrggbbaa" % ", ".join(NAMED[which])
    most = LIMITS.get(which)
    if most is None:
        return (lambda v: isinstance(v, str)), "text"
    return (lambda v: isinstance(v, str) and length(v) <= most), "text of at most %d characters" % most


def properties(kind: str) -> dict[str, str]:
    """The properties an object of the type `kind` can have, each with its kind of value."""
    every = RULES["every"]
    if kind == "frame":
        # A frame is in no group (web/src/engine/frames.ts) and does not fade.
        every = {k: v for k, v in every.items() if k not in ("groups", "opacity", "groupOpacity")}
    return {**TYPES[kind]["needs"], **TYPES[kind]["can"], **every}


def mistakes(obj: dict[str, Any]) -> dict[str, str]:
    """What keeps malzeit from drawing `obj` as it is: by property, what is wrong with it."""
    kind = obj.get("type")
    if not isinstance(kind, str) or kind not in TYPES:
        return {"type": "type has to be one of %s" % ", ".join(TYPES)}
    known = properties(kind)
    out = {key: "%s is missing" % key for key in TYPES[kind]["needs"] if key not in obj}
    for key, value in obj.items():
        if key in ("id", "type"):
            continue
        if key not in known:
            out[key] = "a %s has no %s; it can have %s" % (kind, json.dumps(key), ", ".join(known))
            continue
        check, allowed = _rule(known[key])
        if not check(value):
            out[key] = "%s has to be %s" % (key, allowed)
    if kind == "image" and obj.get("fit") == "crop" and "crop" not in obj:
        out["crop"] = "crop is missing"
    if kind == "shape" and obj.get("shape") == "polygon" and "corners" not in obj:
        out["corners"] = "corners is missing"
    groups = obj.get("groups", [])
    if kind != "frame" and "groupOpacity" not in out and "groups" not in out:
        strange = [g for g in obj.get("groupOpacity", {}) if g not in groups]
        if strange:
            out["groupOpacity"] = "groupOpacity names %s, but the object is not in that group" % json.dumps(strange[0])
    return out


def with_defaults(obj: dict[str, Any]) -> dict[str, Any]:
    """`obj` with the defaults of its type for what it leaves out."""
    kind = obj.get("type")
    defaults = "highlightDefaults" if kind == "stroke" and obj.get("highlight") else "defaults"
    return {**(TYPES[kind].get(defaults, {}) if isinstance(kind, str) and kind in TYPES else {}), **obj}


def with_colours(props: dict[str, Any], kind: Any, highlight: bool = False) -> dict[str, Any]:
    """`props` of an object of the type `kind`, with each colour given by its name as its value; with `highlight`
    those of a stroke of the highlighter."""
    known = properties(kind) if isinstance(kind, str) and kind in TYPES else {}
    out = dict(props)
    for key, value in props.items():
        family, _, which = known.get(key, "").partition(" ")
        if family == "colour" and isinstance(value, str):
            out[key] = NAMED["highlight" if highlight and kind == "stroke" else which].get(value, value)
        elif family == "shadow" and isinstance(value, dict) and isinstance(value.get("color"), str):
            out[key] = {**value, "color": NAMED["line"].get(value["color"], value["color"])}
        elif family == "gradient" and isinstance(value, dict) and isinstance(value.get("stops"), list):
            out[key] = {**value, "stops": [[s[0], NAMED["fill"].get(s[1], s[1])] if isinstance(s, list) and len(s) == 2 and isinstance(s[1], str) else s for s in value["stops"]]}
        elif family == "grids" and isinstance(value, list):
            out[key] = [{**g, "color": NAMED["line"].get(g["color"], g["color"])} if isinstance(g, dict) and isinstance(g.get("color"), str) else g for g in value]
    return out


def turned(point: tuple[float, float], about: tuple[float, float], angle: float) -> tuple[float, float]:
    """`point` turned clockwise by `angle` degrees about `about`, exactly for quarter turns (web/src/engine/turn.ts)."""
    if angle % 90 == 0:
        cos, sin = ((1, 0), (0, 1), (-1, 0), (0, -1))[int(angle // 90) % 4]
    else:
        cos, sin = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    dx, dy = point[0] - about[0], point[1] - about[1]
    return about[0] + dx * cos - dy * sin, about[1] + dx * sin + dy * cos


def own_middle(obj: dict[str, Any]) -> tuple[float, float]:
    """The middle of the box of `obj`, about which it turns; of a text's an estimate."""
    w, h = text_size(obj) if obj["type"] == "text" else (obj["w"], obj["h"])
    return obj["x"] + w / 2, obj["y"] + h / 2


def turned_loop(loop: list[tuple[float, float]], obj: dict[str, Any], back: bool = False) -> list[tuple[float, float]]:
    """`loop`, which belongs to `obj` before it turns, where it is on the board (ADR-6J3VPXSA); or with `back`
    a loop on the board as `obj` has it before it turns."""
    angle = obj.get("angle", 0)
    if not angle:
        return loop
    middle = own_middle(obj)
    return [turned(p, middle, -angle if back else angle) for p in loop]


def box_around(points: list[tuple[float, float]]) -> tuple[float, float, float, float]:
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def corners_of(box: tuple[float, float, float, float]) -> list[tuple[float, float]]:
    x, y, w, h = box
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def box_of(obj: dict[str, Any]) -> tuple[float, float, float, float] | None:
    """The upright box around `obj` as x, y, w, h, or None when it has none that can be told. A text's is an
    estimate: only a browser measures text."""
    kind = obj.get("type")
    if kind == "text" and has_numbers(obj, "x y size") and isinstance(obj.get("text"), str):
        if obj["size"] <= 0 or not is_number(obj.get("w", 1)) or obj.get("w", 1) <= 0:
            return None
        box = (obj["x"], obj["y"], *text_size(obj))
        return box_around(turned_loop(corners_of(box), obj)) if is_number(obj.get("angle")) else box
    if has_numbers(obj, "x y w h"):
        box = obj["x"], obj["y"], obj["w"], obj["h"]
        return box_around(turned_loop(corners_of(box), obj)) if is_number(obj.get("angle")) else box
    points = obj.get("points")
    if kind == "connector" and has_numbers(obj, "x1 y1 x2 y2"):
        points = [obj["x1"], obj["y1"], obj["x2"], obj["y2"]]
    elif isinstance(points, str):
        points = decode_points(points)
    if not points or not _are_points(points):
        return None
    xs, ys = points[::2], points[1::2]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
