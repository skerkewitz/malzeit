"""What a change of the agent does to a board: applying patches, checking and completing what the
agent asks for, and working out how to take a change back. Nothing here talks to the room.

Boards are lists of objects in the order the room holds them, as in the welcome a room sends.
"""

from __future__ import annotations

import uuid
from itertools import chain
from typing import Any, Callable, Iterable, Iterator, NamedTuple

import about
from drawn import on_form
from objects import FLOOR, MIDDLE, TYPES, box_of, decode_points, encode_points, has_numbers, is_number, mistakes, own_middle, turned, with_colours, with_defaults
from pictures import NoPicture, Picture, read

Object = dict[str, Any]
Patch = dict[str, Any]
Box = tuple[float, float, float, float]

GEOMETRY = ("x", "y", "w", "h", "angle", "x1", "y1", "x2", "y2", "start", "end", "size", "points", "corners", "smooth")
"""An object's place and size: one property as far as changes meeting go, as in web/src/engine/patch.ts."""
PLACE = frozenset(("x", "y", "x1", "y1", "x2", "y2", "points"))
"""What of GEOMETRY is a place on the board. A connector's control points count from its ends (web/src/engine/types.ts)."""
TEXT_SIZED = frozenset(("text", "w", "size", "font", "markdown", "cutCode"))
"""What the size of a text follows from."""
FREE_GAP = 60
"""How far from other objects a free place keeps."""
NOT_OBJECTS = ("grid", "palette", about.ID)
"""The entries of a board that are settings of it and nothing on it (web/src/engine/grid.ts)."""
RUN = 256
"""How many ids a run of `_Runs` holds at first; one that grows past twice as many is cut in two."""
FEW = 16
"""Up to how many adds and removes a plain list of the ids is quicker than making `_Runs` of them."""
LONGEST = 80
"""The most characters of a name or text that says which object is meant."""
MOST_NAMED = 20
"""How many objects a refusal names; the rest are counted."""
HOLDS_NO_ENDS = ("connector", "stroke", *NOT_OBJECTS)
"""The types a connector's end cannot stick to."""


class Refused(Exception):
    """What the agent asked for cannot be done; the message says why."""


def named(name: str, names: dict[str, str], held: dict[str, Object]) -> str | None:
    """The id of the object the agent gave `name` in an earlier change, None when it gave it to none
    (room-agent spec, "Names last while the agent is in the room")."""
    if name in names and names[name] not in held:
        raise Refused("the object you named %r is no longer on the board" % name)
    return names.get(name)


def words_of(obj: Object) -> tuple[str, str] | None:
    """The words that tell a reader which object is meant, cut to LONGEST, and the property they are from."""
    for key in ("name", "text", "source"):
        words = " ".join(str(obj.get(key) or "").split())
        if words:
            return key, words if len(words) <= LONGEST else words[: LONGEST - 1].rstrip() + "…"
    return None


def _named_in_lines(objects: list[Object], say: Callable[[Object], str] = lambda obj: "") -> str:
    """A line for each object, for a refusal."""
    lines = []
    for obj in objects[:MOST_NAMED]:
        words = words_of(obj)
        lines.append("\n     the %s %s%s%s" % (obj.get("type"), obj["id"][:8], ' ("%s")' % words[1] if words else "", say(obj)))
    more = len(objects) - MOST_NAMED
    return "".join(lines) + ("\n     and %d more" % more if more > 0 else "")


# --- the room's rules (shared-board spec), as in web/src/engine/patch.ts ----------------------


def with_props(obj: Object, props: dict[str, Any]) -> Object:
    """`obj` with `props` set, null removing a property; its id and type never change."""
    merged = {**obj, **{k: v for k, v in props.items() if k not in ("id", "type")}}
    return {k: v for k, v in merged.items() if v is not None or k not in props}


class _Runs:
    """The ids of a board in order, for many changes: `insert` and `remove` do what they do in a list.

    The ids are in short runs, one after the other, and `run_of` says which run an id is in. So a
    remove searches one run and not the whole board (as IndexedObjects in web/src/engine/patch.ts)."""

    def __init__(self, ids: list[str]) -> None:
        self.count = len(ids)
        self.runs = [ids[start : start + RUN] for start in range(0, len(ids), RUN)] or [[]]
        self.run_of = {i: run for run in self.runs for i in run}

    def __len__(self) -> int:
        return self.count

    def __iter__(self) -> Iterator[str]:
        return chain.from_iterable(self.runs)

    def insert(self, index: int, new: str) -> None:
        index = max(0, index + self.count) if index < 0 else min(index, self.count)
        # Looked for from the nearer end, so that adds on top do not pass all runs.
        if 2 * index < self.count:
            at, start = 0, 0
            while index > start + len(self.runs[at]):
                start += len(self.runs[at])
                at += 1
        else:
            at, start = len(self.runs) - 1, self.count - len(self.runs[-1])
            while index < start:
                at -= 1
                start -= len(self.runs[at])
        run = self.runs[at]
        run.insert(index - start, new)
        self.run_of[new] = run
        self.count += 1
        if len(run) > 2 * RUN:
            rest = run[RUN:]
            del run[RUN:]
            self.runs.insert(at + 1, rest)
            self.run_of.update(dict.fromkeys(rest, rest))

    def remove(self, old: str) -> None:
        self.run_of.pop(old).remove(old)
        self.count -= 1


def apply_patches(board: list[Object], patches: list[Patch]) -> list[Object]:
    """The board after `patches`, leaving out those that do not apply: an add of an id that is
    there, a set or remove of one that is not."""
    listed = [o["id"] for o in board]
    held = dict(zip(listed, board))
    ids = _Runs(listed) if sum("set" not in patch for patch in patches) > FEW else listed
    for patch in patches:
        if "add" in patch:
            obj, index = patch["add"], patch.get("index")
            if obj["id"] not in held:
                held[obj["id"]] = obj
                ids.insert(len(ids) if index is None else index, obj["id"])
        elif "remove" in patch:
            if held.pop(patch["remove"], None) is not None:
                ids.remove(patch["remove"])
        elif patch["set"] in held:
            held[patch["set"]] = with_props(held[patch["set"]], patch["props"])
    return [held[i] for i in ids]


def holders(board: list[Object]) -> dict[str, str]:
    """The frame each object is in, by the ids of both (web/src/engine/frameTree.ts). Of frames that hold
    each other in a circle, as two people can make at once, the one with the lowest id is in none."""
    frames = {o["id"] for o in board if o.get("type") == "frame"}
    held = {o["id"]: o["frame"] for o in board if isinstance(o.get("frame"), str) and o["frame"] in frames}
    done: set[str] = set()
    for frame in sorted(frames):
        way: list[str] = []
        at: str | None = frame
        while at is not None and at not in done:
            done.add(at)
            way.append(at)
            at = held.get(at)
        if at in way:
            del held[min(way[way.index(at) :])]
    return held


def contents(board: list[Object], frame: str) -> set[str]:
    """The ids of everything the frame `frame` holds, through all levels, without its own."""
    held = holders(board)
    inside: dict[str, list[str]] = {}
    for object_id, around in held.items():
        inside.setdefault(around, []).append(object_id)
    out: set[str] = set()
    waiting = [frame]
    while waiting:
        found = inside.get(waiting.pop(), [])
        out.update(found)
        waiting += found
    return out


def in_order(board: list[Object]) -> list[Object]:
    """The objects as they are drawn, the lowest first (web/src/engine/order.ts), without the entries
    of the board's grid, palette and description.

    A frame with `layer` stands in the order with all it holds as one thing. Any other lies on the
    floor of its layer, the board or a frame that is one, below everything there but what has a key
    below FLOOR; what it holds is ordered with what is beside it."""
    objects = [o for o in board if o.get("type") not in NOT_OBJECTS]
    held = holders(board)
    layers = {o["id"] for o in objects if o.get("type") == "frame" and o.get("layer")}

    # Python's sort is stable, as the browser's is: objects without a key keep their order.
    def place(obj: Object) -> tuple[str, str]:
        key = obj.get("order")
        return key or MIDDLE, obj["id"] if key else ""

    # What is below the floor of each layer, and above it; and the frames on the floor in each frame.
    under: dict[str | None, list[Object]] = {}
    items: dict[str | None, list[Object]] = {}
    floors: dict[str | None, list[Object]] = {}
    for obj in sorted(objects, key=place):
        around = layer = held.get(obj["id"])
        while layer is not None and layer not in layers:
            layer = held.get(layer)
        if obj.get("type") == "frame" and obj["id"] not in layers:
            floors.setdefault(around, []).append(obj)
        elif around == layer and (obj.get("order") or MIDDLE) < FLOOR:
            under.setdefault(layer, []).append(obj)
        else:
            items.setdefault(layer, []).append(obj)

    # With a list of its own in place of calls: frames can lie in each other deeper than Python calls.
    out: list[Object] = []
    waiting: list[tuple[str, Any]] = [("layer", None)]
    while waiting:
        what, value = waiting.pop()
        if what == "layer":
            waiting += [("things", items.get(value, [])), ("floor", value), ("things", under.get(value, []))]
        elif what == "floor":
            for frame in reversed(floors.get(value, [])):
                waiting += [("floor", frame["id"]), ("one", frame)]
        elif what == "things":
            for obj in reversed(value):
                waiting += [("layer", obj["id"]), ("one", obj)] if obj["id"] in layers else [("one", obj)]
        else:
            out.append(value)
    return out


def locked_ids(board: list[Object]) -> set[str]:
    """The ids of the locked objects: those that are, and all that share a group with one."""
    locked = {o["id"] for o in board if o.get("locked")}
    grouped = [(o["id"], set(o["groups"])) for o in board if o.get("groups")]
    groups = {g for i, inside in grouped if i in locked for g in inside}
    size = -1
    while size != len(groups):
        size = len(groups)
        for _, inside in grouped:
            if inside & groups:
                groups |= inside
    return locked | {i for i, inside in grouped if inside & groups}


# --- places --------------------------------------------------------------------------------


def side_towards(box: Box, x: float, y: float) -> tuple[float, float]:
    """The middle of the side of `box` that faces (x, y), as shares of the box."""
    left, top, w, h = box
    dx, dy = x - (left + w / 2), y - (top + h / 2)
    # Compared as shares of the box, so that the corners part the sides, whatever its form.
    if abs(dx) * (h or 1) >= abs(dy) * (w or 1):
        return (1, 0.5) if dx >= 0 else (0, 0.5)
    return (0.5, 1) if dy >= 0 else (0.5, 0)


def _held_box(end: Any, held: dict[str, Object]) -> Box | None:
    """The box of what `end` sticks to, before that turns."""
    target = held.get(end["id"]) if isinstance(end, dict) and isinstance(end.get("id"), str) else None
    return box_of({**target, "angle": 0}) if target and target.get("type") not in HOLDS_NO_ENDS and not mistakes(target) else None


def _middle(box: Box) -> tuple[float, float]:
    return box[0] + box[2] / 2, box[1] + box[3] / 2


def place_ends(line: Object, held: dict[str, Object]) -> Object:
    """`line` with each end that sticks to one of `held` where it belongs. An end given without a
    place goes to the middle of the side that faces the other end. Every browser puts bound ends
    in their place as well (ADR-6HRMMRE9), so where a text's box is only an estimate, no harm is done."""
    line = dict(line)
    boxes = {end: _held_box(line.get(end), held) for end in ("start", "end")}

    def middle(end: str, x: str, y: str) -> tuple[Any, Any]:
        box = boxes[end]
        return _middle(box) if box else (line.get(x), line.get(y))

    facing = {"start": middle("end", "x2", "y2"), "end": middle("start", "x1", "y1")}
    for end, x, y in (("start", "x1", "y1"), ("end", "x2", "y2")):
        box = boxes[end]
        if not box:
            continue
        angle = held[line[end]["id"]].get("angle", 0)
        if "fx" not in line[end] and "fy" not in line[end] and all(map(is_number, facing[end])):
            fx, fy = side_towards(box, *turned(facing[end], _middle(box), -angle))
            line[end] = {**line[end], "fx": fx, "fy": fy}
        fx, fy = line[end].get("fx"), line[end].get("fy")
        if is_number(fx) and is_number(fy):
            at = (box[0] + fx * box[2], box[1] + fy * box[3])
            if not line[end].get("exact"):
                at = on_form(held[line[end]["id"]], *at)
            line[x], line[y] = turned(at, _middle(box), angle)
    return line


def place_kept(old: Object, props: dict[str, Any]) -> dict[str, float]:
    """The `x` and `y` with which a text at an angle keeps its upper left corner, as seen in its own upright directions,
    when `props` give it other words or another size and no place; so it grows along itself as in the app (text-tool spec,
    "A text at an angle"). Empty for anything else."""
    now = with_props(old, props)
    if old.get("type") != "text" or not old.get("angle") or not props.keys() & TEXT_SIZED or props.keys() & {"x", "y", "angle"} or mistakes(old) or mistakes(now):
        return {}
    (x, y), about = own_middle(now), own_middle(old)
    if (x, y) == about:
        return {}
    to = turned((x, y), about, old["angle"])
    return {"x": round(now["x"] + to[0] - x, 3), "y": round(now["y"] + to[1] - y, 3)}


def free_place(boxes: list[Box], view: dict[str, float] | None, w: float, h: float) -> tuple[float, float]:
    """Where a box of w x h covers none of `boxes`: in the middle of `view`, or right of what is in
    the way there. Without a view, right of everything."""
    if view is None:
        if not boxes:
            return -w / 2, -h / 2
        return max(b[0] + b[2] for b in boxes) + FREE_GAP, min(b[1] for b in boxes)
    x, y = view["x"] + (view["w"] - w) / 2, view["y"] + (view["h"] - h) / 2
    rows = [b for b in boxes if b[1] < y + h + FREE_GAP and b[1] + b[3] + FREE_GAP > y]
    while True:
        hit = [b for b in rows if b[0] < x + w + FREE_GAP and b[0] + b[2] + FREE_GAP > x]
        if not hit:
            return x, y
        x = max(b[0] + b[2] for b in hit) + FREE_GAP


def moved(obj: dict[str, Any], dx: float, dy: float, keys: Iterable[str] = PLACE) -> dict[str, Any]:
    """`obj`, an object or some properties of one, moved by (dx, dy), or only the places `keys` of it.
    What is no place stays as it is, for `mistakes` to tell."""
    out = dict(obj)
    for key in out.keys() & set(keys):
        value = out[key]
        if key != "points":
            if is_number(value):
                out[key] = value + (dx if key.startswith("x") else dy)
            continue
        points = decode_points(value) if isinstance(value, str) else value
        if isinstance(points, list) and all(map(is_number, points)):
            points = [v + (dy if i % 2 else dx) for i, v in enumerate(points)]
            out[key] = encode_points(points) if isinstance(value, str) else points
    return out


def frame_around(obj: Object, held: dict[str, Object], held_by: dict[str, str] | None = None) -> Object | None:
    """The frame that a relative place of `obj` counts from: the one it is in, None for none."""
    name = obj.get("frame") if held_by is None else held_by.get(obj["id"])
    frame = held.get(name) if isinstance(name, str) else None
    return frame if frame and frame.get("type") == "frame" else None


def relative_to(obj: Object, frame: Object | None) -> Object:
    """`obj`, as `shown` gives it, with its places counted from the top left corner of `frame`, and
    marked so (room-agent spec, "Read places relative to the frame")."""
    if frame is None or not has_numbers(frame, "x y"):
        return obj
    out = moved(obj, -frame["x"], -frame["y"])
    for key in out.keys() & PLACE:
        value = out[key]
        if is_number(value) and key != "points":
            out[key] = round(value, 6)
        elif isinstance(value, list):
            out[key] = [round(v, 6) for v in value]
    return {"relative": True, **out}


def key_on_top(top: str, index: int) -> str:
    """An order key above `top`, higher for a higher `index`: a longer fraction of the same number."""
    digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    place = ""
    for _ in range(3):
        index, digit = divmod(index, len(digits))
        place = digits[digit] + place
    return top + "V" + place + "V"


# --- what the agent asks for ----------------------------------------------------------------


Whose = Callable[[Object], "str | None"]


class Prepared(NamedTuple):
    patches: list[Patch]
    """What to send to the room."""
    names: dict[str, str]
    """The id each new object got, by the name the agent gave it."""
    pictures: dict[str, Picture]
    """The pictures of the new images that came from files, by the images' ids; they go to the room before `patches`."""
    together: list[dict[str, Any]]
    """For each patch that removes a group, or a frame with what it holds: the patch, how many objects go, and those of others."""
    counted: set[str]
    """What goes by those patches."""


class _Request:
    """One list of the agent, turned into patches (room-agent spec, "Change the board in one step")."""

    def __init__(self, board: list[Object], asked: list[Any], view: dict[str, float] | None, free: bool, known: dict[str, str],
                 read_file: Callable[[str], Picture], whose: Whose):
        self.whose = whose
        self.together: list[dict[str, Any]] = []
        self.counted_only: set[str] = set()
        self.board, self.asked, self.view, self.free, self.known, self.read_file = board, asked, view, free, known, read_file
        self.held = {o["id"]: o for o in board}
        self.locked = locked_ids(board)
        self.pictures = {o.get("picture") for o in board if o.get("type") == "image"}
        self.files: dict[str, Picture] = {}
        """The pictures of files, by the ids of the new images."""
        self.wrong: list[tuple[int, str]] = []
        self.names: dict[str, str] = {}
        self.added: set[str] = set()
        """The names of this list whose object the list has added so far."""
        self.plan: list[tuple[int, str, str, dict[str, Any]]] = []
        self.placed: dict[str, set[str]] = {}
        """What of its place the list gave each object on the board: a frame that moves leaves it there."""
        self.counted: dict[str, str] = {}
        """The frame that the place the list gave an object counts from, by the ids of both."""
        self.along: set[str] = set()
        """What went along with a frame that the list moved."""
        self.about: dict[str, Any] = {}
        """What the list changes of the board's description and tags."""

    def result(self) -> Prepared:
        self.name_new()
        for at, patch in enumerate(self.asked):
            try:
                self.take(at, patch)
            except Refused as refused:
                self.wrong.append((at, str(refused)))
        self.finish()
        if self.wrong:
            # In the order of the list, each once: several patches can meet on one object.
            lines = dict.fromkeys("  %d: %s" % mistake for mistake in sorted(self.wrong, key=lambda m: m[0]))
            raise Refused("nothing was changed; counting the list from 0:\n" + "\n".join(lines))
        patches = self.patches()
        shown = {p["add"]["id"]: p["add"].get("picture") for p in patches if "add" in p}
        # Not of an image that the list removes again or gives another picture.
        return Prepared(patches, self.names, {i: picture for i, picture in self.files.items() if shown.get(i) == picture.name}, self.together, self.counted_only)

    def name_new(self) -> None:
        for at, patch in enumerate(self.asked):
            obj = patch.get("add") if isinstance(patch, dict) else None
            if isinstance(obj, dict):
                name = obj.get("id", "#%d" % at)
                if isinstance(name, str) and name and name not in self.names and name not in self.held:
                    self.names[name] = str(uuid.uuid4())

    def find(self, name: Any) -> str:
        """The id `name` stands for: a new object's name, a whole id, the name of an object from an
        earlier change, or the start of an id on the board."""
        if not isinstance(name, str) or not name:
            raise Refused("an object goes by its id, as text")
        if name in self.names:
            return self.names[name]
        # The whole id wins: it can be the start of another.
        if name in self.held:
            return name
        earlier = named(name, self.known, self.held)
        if earlier is not None:
            return earlier
        found = [i for i in self.held if i.startswith(name) and i not in self.names.values()]
        if len(found) != 1:
            raise Refused("%s has an id that starts with %r" % ("more than one object" if found else "no object", name))
        return found[0]

    def target(self, name: Any) -> str:
        """The id of the object a patch sets or removes. Until the list has added its new object, a
        name used again is still the earlier one, so that one list can replace an object."""
        if isinstance(name, str) and name in self.names and name not in self.added:
            earlier = named(name, self.known, self.held)
            if earlier is not None:
                return earlier
        return self.find(name)

    def linked(self, props: dict[str, Any]) -> dict[str, Any]:
        """`props` with whole ids, and points as a room holds them."""
        props = dict(props)
        if isinstance(props.get("frame"), str):
            props["frame"] = self.find(props["frame"])
        for end in ("start", "end"):
            value = props.get(end)
            if isinstance(value, str):
                props[end] = {"id": self.find(value)}
            elif isinstance(value, dict) and "id" in value:
                props[end] = {**value, "id": self.find(value["id"])}
        points = props.get("points")
        if isinstance(points, list) and points and len(points) % 2 == 0 and all(map(is_number, points)):
            props["points"] = encode_points(points)
        return props

    def on_board(self, object_id: str, now: Object, props: dict[str, Any]) -> dict[str, Any]:
        """`props`, whose places count from the frame the object is in with them, with places on the
        board. `now` is the object before them."""
        after = {**now, **props}
        if isinstance(props.get("frame"), str):
            after["frame"] = self.find(props["frame"])
        # Only a circle that two people made needs the whole board to tell the frame.
        circle = object_id in self.held and "frame" not in props and self.in_itself(object_id)
        frame = frame_around(after, self.held, holders(list(self.held.values())) if circle else None)
        if frame is None:
            if after.get("frame") in self.names.values() and after["frame"] not in self.held:
                raise Refused("its place is relative to a frame that comes further down in the list; add the frame first")
            raise Refused("its place is relative, but it is in no frame")
        self.counted[object_id] = frame["id"]
        if not has_numbers(frame, "x y"):
            return props  # a mistake of the frame, which `finish` tells
        out = moved(props, frame["x"], frame["y"])
        # What `read` gave and comes back is the place as it was, to the last digit.
        return {k: now[k] if k in PLACE and is_number(v) and is_number(now.get(k)) and abs(v - now[k]) < 1e-5 else v for k, v in out.items()}

    def give_place(self, object_id: str, props: dict[str, Any], relative: bool) -> None:
        """Notes which places the list gave the object, and whether they are places on the board."""
        given = props.keys() & PLACE
        if relative:
            self.placed.get(object_id, set()).difference_update(given)
        elif given:
            self.placed.setdefault(object_id, set()).update(given)
            self.counted.pop(object_id, None)

    def take_along(self, at: int, frame: str, dx: float, dy: float) -> None:
        """Moves what the frame `frame` holds by (dx, dy), through all levels and locked objects too, as a
        browser does (frames spec, "Pick and move a frame"). A place on the board that the list gave
        stays, and with it what a frame placed so holds."""
        inside: dict[str, list[str]] = {}
        for object_id, around in holders(list(self.held.values())).items():
            inside.setdefault(around, []).append(object_id)
        new = set(self.names.values())
        waiting = [(frame, dx, dy)]
        while waiting:
            around, dx, dy = waiting.pop()
            for object_id in inside.get(around, []):
                placed = self.placed.get(object_id, set())
                obj = self.held[object_id]
                keys = (obj.keys() & PLACE) - placed
                self.held[object_id] = moved(obj, dx, dy, keys)
                if keys and object_id not in new and object_id not in self.along:
                    self.along.add(object_id)
                    self.plan.append((at, "along", object_id, dict.fromkeys(keys)))
                if obj.get("type") == "frame":
                    waiting.append((object_id, 0 if "x" in placed else dx, 0 if "y" in placed else dy))

    def take(self, at: int, patch: Any) -> None:
        keys = set(patch) if isinstance(patch, dict) else set()
        relative = patch["relative"] if "relative" in keys and "remove" not in keys else False
        if not isinstance(relative, bool):
            raise Refused('"relative" has to be true or false')
        if "remove" not in keys:
            keys.discard("relative")
        if keys == {"about"}:
            props, wrong = about.changes(with_props(about.of(self.board), self.about), patch["about"])
            self.wrong += [(at, text) for text in wrong]
            self.about.update(props)
        elif keys == {"add"} and isinstance(patch["add"], dict):
            obj = patch["add"]
            name = obj.get("id", "#%d" % at)
            if not isinstance(name, str) or name not in self.names or self.names[name] in self.held:
                raise Refused("the id %r is taken, or no text" % (name,))
            self.added.add(name)
            new = {**with_defaults(obj), "id": self.names[name]}
            if new.get("type") == "image" and "file" in new:
                new = self.with_picture(at, new)
            if relative:
                new = self.on_board(new["id"], {}, new)
            self.give_place(new["id"], new, relative)
            self.held[new["id"]] = with_colours(self.linked(new), new.get("type"), bool(new.get("highlight")))
            self.plan.append((at, "add", new["id"], {}))
        elif keys == {"set", "props"} and isinstance(patch["props"], dict):
            object_id = self.target(patch["set"])
            old = self.held.get(object_id)
            if old is None:
                raise Refused("%r is not on the board at this place of the list" % patch["set"])
            given = self.on_board(object_id, old, patch["props"]) if relative else patch["props"]
            props = with_colours(self.linked(given), old.get("type"), bool(given.get("highlight", old.get("highlight"))))
            if props.keys() & {"id", "type"}:
                raise Refused("an object's id and type cannot be changed")
            if old.get("type") not in TYPES:
                raise Refused("a %s cannot be changed" % old.get("type"))
            if old["type"] == "image" and "file" in props:
                raise Refused("only a new image takes a file; add one and remove this one")
            unlocks = "locked" in props and not props["locked"] and old.get("locked")
            self.refuse_locked(object_id, patch["set"], bool(unlocks))
            props = {**props, **place_kept(old, props)}
            now = self.held[object_id] = with_props(old, props)
            self.plan.append((at, "set", object_id, props))
            self.give_place(object_id, props, relative)
            if old.get("type") == "frame" and has_numbers(old, "x y") and has_numbers(now, "x y"):
                dx, dy = now["x"] - old["x"], now["y"] - old["y"]
                if dx or dy:
                    self.take_along(at, object_id, dx, dy)
        elif keys == {"remove"}:
            object_id = self.target(patch["remove"])
            if object_id not in self.held:
                raise Refused("%r is not on the board at this place of the list" % patch["remove"])
            self.refuse_locked(object_id, patch["remove"], False)
            self.move_out(at, object_id)
            del self.held[object_id]
            self.plan.append((at, "remove", object_id, {}))
        elif keys <= {"remove", "contents", "others"} and "remove" in keys or keys <= {"remove_group", "frame", "contents", "others"} and "remove_group" in keys:
            self.remove_together(at, patch)
        else:
            raise Refused(
                'a patch is {"add": object}, {"set": id, "props": {...}}, {"remove": id}, {"remove": id, "contents": true}, {"remove_group": name} or {"about": {...}}; '
                '"relative": true may stand beside add and set, "frame": id and "contents": true beside remove_group'
            )

    def remove_together(self, at: int, patch: Patch) -> None:
        """Removes a frame with all it holds, or a group (room-agent spec, "Remove a group, or a frame with all it holds")."""
        for key in ("contents", "others"):
            if not isinstance(patch.get(key, False), bool):
                raise Refused('"%s" has to be true or false' % key)
        board = list(self.held.values())
        if "remove" in patch:
            what = "the frame %r" % patch["remove"]
            if not patch.get("contents"):
                if "others" in patch:
                    raise Refused('"others" stands beside "contents": true or remove_group only')
                return self.take(at, {"remove": patch["remove"]})
            frame = self.frame_meant(patch["remove"], '"contents": true removes a frame with what it holds')
            gone = {frame} | contents(board, frame)
        else:
            group = patch["remove_group"]
            if not isinstance(group, str) or not group:
                raise Refused("a group goes by its name, as text")
            what = "the group %r" % group
            inside = contents(board, self.frame_meant(patch["frame"], '"frame" limits remove_group to a frame')) if "frame" in patch else self.held.keys()
            gone = {o["id"] for o in board if group in (o.get("groups") or ()) and o["id"] in inside}
            if not gone:
                raise Refused("no object %s is in a group named %r" % ("in the frame %r" % patch["frame"] if "frame" in patch else "on the board", group))
            if patch.get("contents"):
                frames = [i for i in gone if self.held[i].get("type") == "frame"]
                if not frames:
                    raise Refused('%s has no frame in it, so leave "contents" out' % what)
                for frame in frames:
                    gone |= contents(board, frame)
        locked = [o for o in board if o["id"] in gone & self.locked]
        if locked:
            self.wrong.append((at, "%s cannot be removed; locked, or grouped with an object that is:%s" % (what, _named_in_lines(locked))))
        on_board = [o for o in self.board if o["id"] in gone]
        theirs = {o["id"]: why for o in on_board for why in [self.whose(o)] if why}
        if theirs and not patch.get("others"):
            self.wrong.append((at, '%s has %d of %d objects that are not only yours:%s\n     If your user says that they may go too, add "others": true to the patch. Yours is what you added since you joined.' % (
                what, len(theirs), len(on_board), _named_in_lines([o for o in on_board if o["id"] in theirs], lambda o: ": " + theirs[o["id"]]))))
        if locked or theirs and not patch.get("others"):
            return
        for moved_out in out_of_frames(board, gone):
            object_id, props = moved_out["set"], moved_out["props"]
            self.held[object_id] = {**self.held[object_id], **props}
            self.plan.append((at, "set", object_id, props))
        for object_id in [o["id"] for o in board if o["id"] in gone]:
            del self.held[object_id]
            self.plan.append((at, "remove", object_id, {}))
        told = {**{k: v for k, v in patch.items() if k != "others"}, "objects": len(on_board)}
        if theirs:
            told["of_others"] = [{"id": o["id"], "type": o.get("type"), **dict([words_of(o)] if words_of(o) else []), "why": theirs[o["id"]]} for o in on_board if o["id"] in theirs]
        self.together.append(told)
        self.counted_only |= gone

    def frame_meant(self, name: Any, what_for: str) -> str:
        """The id of the frame `name` stands for, which has to be on the board at this place of the list."""
        object_id = self.target(name)
        if object_id not in self.held:
            raise Refused("%r is not on the board at this place of the list" % name)
        if self.held[object_id].get("type") != "frame":
            raise Refused("%s, and %r is a %s" % (what_for, name, self.held[object_id].get("type")))
        return object_id

    def with_picture(self, at: int, image: Object) -> Object:
        """The new `image` with the picture of its `file`, and the size it leaves out. It keeps its proportions, as an
        image that a person pastes (images spec, "New images keep their proportions")."""
        image = {"keepRatio": True, **image}
        file = image.pop("file")
        if "picture" in image:
            raise Refused("an image has a file or a picture, not both")
        if not isinstance(file, str) or not file:
            raise Refused("file has to be the path of a PNG or JPEG file")
        try:
            picture = self.read_file(file)
        except NoPicture as error:
            self.wrong.append((at, str(error)))
            picture = Picture(file, "", b"", 1, 1)  # stands in, so that what refers to the image is no mistake too
        self.files[image["id"]] = picture
        self.pictures.add(picture.name)
        return {**picture.sized(image), "picture": picture.name}

    def move_out(self, at: int, removed: str) -> None:
        """Puts what the frame `removed` holds into the frame around it, as Remove frame does."""
        held = holders(list(self.held.values()))
        around = held.get(removed)
        for object_id in [i for i, frame in held.items() if frame == removed and around is not None]:
            self.held[object_id] = {**self.held[object_id], "frame": around}
            self.plan.append((at, "set", object_id, {"frame": around}))

    def refuse_locked(self, object_id: str, name: str, unlocks: bool) -> None:
        if unlocks:
            before = [o for i, o in self.held.items() if i != object_id]
            self.locked = locked_ids([*before, with_props(self.held[object_id], {"locked": None})])
        if object_id in self.locked:
            kind = self.held[object_id].get("type")
            raise Refused("the %s %r is locked, or grouped with an object that is" % (kind, name))

    def finish(self) -> None:
        """Completes the objects and checks each as it is after the whole list."""
        added = [i for _, kind, i, _ in self.plan if kind == "add" and i in self.held]
        tops = [o["order"] for o in self.board if isinstance(o.get("order"), str)]
        if tops and max(tops) > MIDDLE:
            for n, object_id in enumerate(added):
                self.held[object_id].setdefault("order", key_on_top(max(tops), n))
        if self.free and not self.wrong:
            self.move_free(self.free_to_move(added))
        before = {o["id"]: o for o in self.board}
        for at, kind, object_id, props in self.plan:
            obj = self.held.get(object_id)
            if kind == "remove" or obj is None:
                continue
            if obj.get("type") == "connector" and (kind == "add" or props.keys() & set(GEOMETRY)):
                obj = self.held[object_id] = place_ends(obj, self.held)
            if kind == "along":
                continue  # only its place is new, so any mistake in it was there before
            # What was wrong before is not the agent's; the property may have come from a newer malzeit.
            old = mistakes(before[object_id]) if object_id in before else {}
            self.wrong += [(at, text) for key, text in mistakes(obj).items() if key in props or old.get(key) != text]
            self.wrong += [(at, text) for text in self.loose(obj)]
            if (kind == "add" or "frame" in props) and self.in_itself(object_id):
                self.wrong.append((at, "a frame cannot be in itself or in a frame that it holds"))

    def in_itself(self, object_id: str) -> bool:
        """Whether the frames around `object_id` lead back to it."""
        at, passed = self.held[object_id].get("frame"), set()
        while isinstance(at, str) and at in self.held and at not in passed:
            passed.add(at)
            at = self.held[at].get("frame")
        return object_id in passed

    def loose(self, obj: Object) -> list[str]:
        """What `obj` refers to that cannot be what it refers to it as."""
        out = []
        for end in ("start", "end"):
            value = obj.get(end)
            target = self.held.get(value["id"]) if isinstance(value, dict) and isinstance(value.get("id"), str) else None
            if target and target.get("type") in HOLDS_NO_ENDS:
                out.append("%s cannot stick to a %s" % (end, target.get("type")))
        frame = self.held.get(obj["frame"]) if isinstance(obj.get("frame"), str) else None
        if frame and frame.get("type") != "frame":
            out.append("frame is the id of a %s, not of a frame" % frame.get("type"))
        if obj.get("type") == "image" and "picture" not in mistakes(obj) and obj["picture"] not in self.pictures:
            out.append("the room does not have this picture; only pictures of images on the board can be used, or a file: {\"file\": path} in place of the picture")
        return out

    def free_to_move(self, added: list[str]) -> list[str]:
        """Those of `added` that may go to a free place: not what counts from a frame that stays."""
        new, out = set(added), []
        for object_id in added:
            at, passed = object_id, set()
            while at in self.counted and at not in passed:
                passed.add(at)
                at = self.counted[at]
            if at in new:
                out.append(object_id)
        for at, kind, object_id, _ in self.plan:
            if kind == "set" and object_id not in new and self.counted.get(object_id) in out:
                self.wrong.append((at, "--free moves only new objects, so an object on the board cannot be placed relative to a new frame with it"))
        return out

    def move_free(self, added: list[str]) -> None:
        """Moves the new objects together to where they cover nothing (room-agent spec, "Find a
        free place")."""
        new = {i: self.held[i] for i in added}
        # A connector between other objects has no place of its own until they have theirs.
        boxes = [b for b in (box_of(o) for o in new.values() if not mistakes(place_ends(o, self.held) if o.get("type") == "connector" else o)
                             and not (o.get("start") or o.get("end"))) if b]
        if not boxes:
            return
        left, top = min(b[0] for b in boxes), min(b[1] for b in boxes)
        w, h = max(b[0] + b[2] for b in boxes) - left, max(b[1] + b[3] for b in boxes) - top
        others = [b for b in (box_of(o) for i, o in self.held.items() if i not in new) if b]
        x, y = free_place(others, self.view, w, h)
        for object_id, obj in new.items():
            if all(is_number(obj[k]) for k in ("x", "y", "x1", "y1", "x2", "y2") if k in obj):
                self.held[object_id] = moved(obj, round(x - left), round(y - top))

    def patches(self) -> list[Patch]:
        out: list[Patch] = []
        for _, kind, object_id, props in self.plan:
            obj = self.held.get(object_id)
            if kind == "remove":
                out.append({"remove": object_id})
            elif obj is None:
                continue  # added or set, and removed again further down the list
            elif kind == "add":
                out.append({"add": obj})
            else:
                # As the object is in the end; a new place travels whole, so that two moves by two
                # people never mix (shared-board spec, "Both drag the same note").
                keys = set(props) | ({k for k in GEOMETRY if k in obj} if props.keys() & set(GEOMETRY) else set())
                out.append({"set": object_id, "props": {k: obj.get(k) for k in sorted(keys)}})
        added = {p["add"]["id"] for p in out if "add" in p}
        gone = {i for _, kind, i, _ in self.plan if kind == "add"} - added
        return [p for p in out if p.get("remove") not in gone] + self.about_patches()

    def about_patches(self) -> list[Patch]:
        """As the app does it: when two add the entry at once, the second add does not apply, but what it sets does."""
        entry = about.of(self.board)
        props = {k: v for k, v in self.about.items() if entry.get(k) != v}
        add: list[Patch] = [] if entry in self.board else [{"add": dict(about.EMPTY)}]
        return [*add, {"set": about.ID, "props": props}] if props else []


def prepare(board: list[Object], asked: Any, view: dict[str, float] | None = None, free: bool = False, known: dict[str, str] | None = None,
            read_file: Callable[[str], Picture] = read, whose: Whose = lambda obj: None) -> Prepared:
    """The patches that do what the agent asks for on `board`, whole and valid. `view` is what
    somebody sees, for `free`, which moves all new objects to a free place. `known` has the ids of
    objects by the names the agent gave them in earlier changes. `read_file` gives the picture of a file.
    `whose` says why an object is not the agent's alone, None when it is. Raises Refused with
    every mistake in the list (room-agent spec, "Refuse what malzeit cannot draw")."""
    if not isinstance(asked, list) or not asked:
        raise Refused("a change is a list of patches, with at least one")
    return _Request(board, asked, view, free, known or {}, read_file, whose).result()


# --- taking back ----------------------------------------------------------------------------


class Step(NamedTuple):
    """What a change of the agent did to one object: None where it was not there."""

    id: str
    before: Object | None
    after: Object | None
    index: int
    """Where the object was in the board's list before."""
    locked: bool = False
    """Whether it was locked after the change: a locked object goes along with its frame."""


def steps_of(before: list[Object], after: list[Object]) -> list[Step]:
    """What differs between two boards, object by object."""
    old = {o["id"]: (n, o) for n, o in enumerate(before)}
    new = {o["id"]: o for o in after}
    locked = locked_ids(after)
    if about.ID in new:
        # The entry of the description is as good as always there: undo takes back what was set, and not the entry
        # with what others set since.
        old.setdefault(about.ID, (len(before), about.EMPTY))
    changed = [Step(i, o, new.get(i), n, i in locked) for i, (n, o) in old.items() if new.get(i) != o]
    return changed + [Step(i, None, o, -1, i in locked) for i, o in new.items() if i not in old]


def left_by_agent(own: dict[str, Object], steps: list[Step]) -> dict[str, Object]:
    """The objects the agent added, each as the agent's own changes left it: `own` after `steps`, its
    next change. What differs from them on the board, somebody else changed (ADR-6J3C6DPN)."""
    out = dict(own)
    for step in steps:
        if step.before is None and step.after is not None:
            out[step.id] = step.after
        elif step.before is not None and step.after is not None and step.id in own:
            # Only what the agent changed: a new place travels whole, with a size that somebody else gave it.
            changed = {k: step.after.get(k) for k in {**step.before, **step.after} if step.before.get(k) != step.after.get(k)}
            out[step.id] = with_props(own[step.id], changed)
    return out


def left_after_undo(own: dict[str, Object], earlier: dict[str, Object], patches: list[Patch]) -> dict[str, Object]:
    """`own` once `patches` took back a change before which it was `earlier`. A value that goes back
    can be somebody else's, so it is the agent's only if it was before."""
    out = dict(own)
    for patch in patches:
        if "remove" in patch:
            out.pop(patch["remove"], None)
        elif "set" in patch and patch["set"] in own:
            was = earlier.get(patch["set"], patch["props"])
            out[patch["set"]] = with_props(own[patch["set"]], {k: was.get(k) for k in patch["props"]})
    return out


def follows_others(was: Object, obj: Object) -> set[str]:
    """The properties of `obj` that follow other objects, so that a difference from `was` is no change of `obj` itself:
    the places of a connector's stuck ends, and the frame they lead it into."""
    out: set[str] = set()
    if obj.get("type") == "connector":
        for end, place in (("start", ("x1", "y1")), ("end", ("x2", "y2"))):
            if obj.get(end) and obj.get(end) == was.get(end):
                out.update(place, ("frame",))
    return out


def changed_by_others(own: Object, obj: Object) -> list[str]:
    """The properties of `obj` that are not as the agent left them in `own`. What changes by itself when
    somebody changes another object is not told: the drawing order, and a connector's stuck ends with
    the frame they lead it into."""
    ignored = {"order", *follows_others(own, obj)}
    return [k for k in {**own, **obj} if k not in ignored and own.get(k) != obj.get(k)]


def used_by_others(board: list[Object], own: dict[str, Object], gone: set[str]) -> dict[str, str]:
    """Those of the objects `gone` that something else on `board` needs because somebody else made it
    so, by id, and what for: a connector that sticks to one, or an object in a frame."""
    out: dict[str, str] = {}
    for obj in board:
        if obj["id"] in gone:
            continue
        mine = own.get(obj["id"], {})
        for key in ("start", "end", "frame"):
            now, was = (o.get(key) if key == "frame" else (o.get(key) or {}).get("id") for o in (obj, mine))
            if isinstance(now, str) and now in gone and now != was:
                out.setdefault(now, "somebody else put something into it" if key == "frame" else "somebody else stuck a connector to it")
    return out


def taking_back(board: list[Object], steps: list[Step], own: dict[str, Object] | None = None) -> tuple[list[Patch], list[str]]:
    """The patches that take `steps` back on `board` as it is now, and what stays because somebody
    else changed, used or deleted it since (room-agent spec, "Take back a change" and "What others did to an
    added object"). `own` has the
    agent's objects as `left_by_agent` gives them; without it, `steps` are all the agent did."""
    own = left_by_agent({}, steps) if own is None else own
    now = {o["id"]: o for o in board}
    locked = locked_ids(board)
    patches: list[Patch] = []
    left: list[str] = []
    added: list[str] = []
    for step in steps:
        obj = now.get(step.id)
        if step.after is None:
            continue
        if obj is None:
            left.append("%s: deleted since" % step.id)
        elif step.id in locked and not step.locked:
            left.append("%s: locked since" % step.id)
        elif step.before is None:
            theirs = changed_by_others(own.get(step.id, step.after), obj)
            if theirs:
                left.append("%s: kept, as somebody else changed its %s" % (step.id, ", ".join(theirs)))
            else:
                added.append(step.id)
        else:
            before, after = step.before, step.after
            mine = [k for k in {**before, **after} if before.get(k) != after.get(k)]
            back = [k for k in mine if obj.get(k) == after.get(k)]
            if any(obj.get(k) != after.get(k) for k in GEOMETRY):
                # Moved since: it stays where it is, but what becomes a polygon again needs its corners.
                back = [k for k in back if k not in GEOMETRY or (k in ("corners", "smooth") and "shape" in back)]
            if back:
                patches.append({"set": step.id, "props": {k: before.get(k) for k in back}})
            left += ["%s: %s changed since" % (step.id, k) for k in mine if k not in back]
    rest = apply_patches(board, patches)
    used = used_by_others(rest, own, set(added))
    left += ["%s: kept, as %s" % (i, used[i]) for i in added if i in used]
    gone = {i for i in added if i not in used}
    patches += out_of_frames(rest, gone)
    patches += [{"remove": i} for i in added if i in gone]
    # Back into the list from the front, so that each index counts the ones before it.
    removed = sorted((s for s in steps if s.after is None and s.id not in now), key=lambda s: s.index)
    patches += [{"add": s.before, "index": s.index} for s in removed]
    return patches, left


def out_of_frames(board: list[Object], gone: set[str]) -> list[Patch]:
    """The patches that put what stays of what the frames among `gone` hold into the frame around those,
    as Remove frame does. Without one it goes on naming the frame that is gone, which counts as none."""
    held = holders(board)
    out: list[Patch] = []
    for object_id, around in held.items():
        at: str | None = around
        while at in gone:
            at = held.get(at)
        if object_id not in gone and at is not None and at != around:
            out.append({"set": object_id, "props": {"frame": at}})
    return out


def shown(obj: Object, held: dict[str, Object], full: bool) -> Object:
    """`obj` as the agent reads it: stuck ends where they are drawn, and handwriting as its box and
    number of points, or with `full` as the points themselves."""
    if obj.get("type") == "connector" and (obj.get("start") or obj.get("end")):
        return place_ends(obj, held)
    if obj.get("type") != "stroke":
        return obj
    points = obj.get("points")
    points = decode_points(points) if isinstance(points, str) else points
    if full or not points:
        return {**obj, "points": points}
    box = box_of(obj)
    out = {**obj, "points": len(points) // 2}
    return {**out, **dict(zip("xywh", (round(v, 1) for v in box)))} if box else out
