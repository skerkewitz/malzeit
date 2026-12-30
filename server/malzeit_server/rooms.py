"""Rooms: boards that several people change at the same time, kept in memory while the server
runs (rooms, shared-board and room-server specs; design of add-collaboration).

The server puts every change of a room in one order and numbers it; every browser applies the
changes in that order, so all boards end the same. A change is a list of patches (see
web/src/engine/patch.ts, whose rules `Board.plan` follows): add an object, remove one, or
set some properties of one. Work in progress and pointers are passed on to the others as they
are; they never touch the board.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import json
import math
import queue
import re
import threading
import time
import uuid
from collections import OrderedDict, deque
from typing import Any, Callable, Dict, List, Optional, Tuple

# Eight colours that differ from each other and carry white text (rooms spec, "Screen names
# and colours").
COLOURS = ["#e03131", "#1971c2", "#2f9e44", "#e8590c", "#9c36b5", "#0c8599", "#c2255c", "#846358"]

MAX_PICTURE = 4 * 1024 * 1024
"""The largest picture of an image, in bytes (room-server spec, "Limits on room pictures")."""
MAX_PICTURE_PIXELS = 16_000_000
"""The most pixels a picture may declare in its header (room-server spec, "Limits on room
pictures"): a browser that decodes a larger one can crash, and malzeit stores none larger."""
MAX_ROOM_PICTURES = 100 * 1024 * 1024
"""The most bytes of pictures one room holds."""
MAX_BOARD = 20 * 1024 * 1024
"""The largest board, in bytes of JSON: far above what a drawn board needs."""
MAX_REQUEST = MAX_BOARD + 4 * 1024 * 1024
"""The largest request body with a new room or messages, in bytes: a board of MAX_BOARD, and what a change
that puts it in place of another board needs besides, some 50 bytes for each object (ADR-6J34Q7W0)."""
LARGE_REQUEST = 4 * 1024 * 1024
"""The bytes above which requests are read as JSON and applied one at a time, over all rooms: read,
JSON can take over twenty times its size in memory (ADR-6J34Q7W0)."""
MAX_OBJECTS = 20_000
"""The most objects of a room's board (room-server spec, "Limits on a room's board"): five times the
board malzeit is measured against, nine 4K screens of handwriting (ADR-6HPH4XF4)."""
MAX_PATCHES = 2 * MAX_OBJECTS
"""The most patches of one change: the largest real change puts a full board in place of a full one.
`--max-objects` and `--max-patches` set other numbers for a server (`Rooms`)."""
MAX_DEPTH = 32
"""How deep the lists and objects of a request nest at most: far above what a board needs."""
MAX_SAFE_INTEGER = 2**53 - 1
"""The largest whole number a browser holds exactly (Number.MAX_SAFE_INTEGER): one larger, such
as one of hundreds of digits, it reads as another number or as Infinity."""
MAX_NAME = 40
MAX_ID = 100
REMEMBERED_CHANGES = 1000
"""How many change ids per person the room remembers, to ignore one that is sent again."""
REMEMBERED_DEPARTED = 10_000
"""How many change ids of the people who left the room remembers, over all of them (room-server
spec, "A change is applied once"): about 80 bytes each, so under 1 MB per room."""
GRACE = 10.0
"""Seconds a person stays in the room after their event stream closed, so that a reconnect
after a short drop keeps their colour and does not show as leaving and joining."""
KEEPALIVE = 15.0
"""Seconds between comment lines on a quiet event stream, so that nothing closes it."""
EXPIRY = 24 * 60 * 60.0
"""Seconds a room stays with nobody in it before the server removes it (room-server spec, "Empty
rooms expire")."""
MAX_ROOMS = 100
"""The most rooms the server holds at a time (room-server spec, "A limit on the number of
rooms")."""
FRESH = 60.0
"""Seconds after it was made in which a room nobody has joined yet does not give way to a new
room (room-server spec, "Which room gives way"): the browser that made it joins right after."""
MAX_UNJOINED = 10
"""The most rooms nobody has joined yet (room-server spec, "Which room gives way"). Each such room
can push out a room people used; beyond this many, a new room takes the place of one of them,
so a loop that only makes rooms pushes out at most this many used rooms."""
SHORT_LINK_RETRY = 60.0
"""Seconds after is.gd gave no short link in which a room does not ask again (room-server spec,
"When is.gd gives no short link")."""
MAX_WAITING = 8 * 1024 * 1024
"""The most characters of events that wait for one event stream besides the largest of them
(room-server spec, "A stream that does not keep up is closed"). A change as large as a board fits
that way, and a browser that stopped reading is still cut off after 8 MB of small events."""

LOOK_TRY = 8.0
"""Seconds a page has to draw a picture of the board before the next one is asked (room-server spec,
"Which tab draws"), or to tell what is selected in it."""
LOOK_PAGES = 3
"""The most pages asked for one picture of the board."""
MAX_LOOKS = 4
"""The most questions for a picture or a selection that are open in a room at a time (room-server spec,
"Limits on pictures of the board")."""
LOOKS_A_MINUTE = 30
"""The most questions for a picture or a selection in a room within a minute."""
MAX_LOOK_BYTES = 2 * 1024 * 1024
"""The largest picture of the board, in bytes."""
MAX_LOOK_SIDE = 1568
"""The longest side of a picture of the board, in pixels (PICTURE_SIDE in web/src/engine/export.ts)."""

MAX_TRAILS = 8
"""The most pieces of laser trails in one message (room-server spec, "Limits on the trail of the laser
pointer"); laser.ts has the same numbers."""
MAX_TRAIL_POINTS = 500
"""The most points of laser trails in one message, over all its pieces."""

MAX_VERSION = 2**31 - 1
"""The highest malzeit version a browser may send (room-server spec, "A page that sends no
version")."""
OUTDATED = 409
"""The status for a browser whose version is lower than its room's (room-server spec, "A room's
malzeit version"; ADR-6HR66APX)."""

# Why the server refused, for programs: sent beside the status and the English text (room-server
# spec, "A refusal says why for programs"; ADR-6J34Q8J8). A page or tool keeps to these words, so they
# never change; new ones may come.
REQUEST_TOO_LARGE = "request-too-large"
TOO_MANY_PATCHES = "too-many-patches"
TOO_MANY_OBJECTS = "too-many-objects"
BOARD_TOO_LARGE = "board-too-large"
ROOMS_IN_USE = "rooms-in-use"
ROOMS_WAITING = "rooms-waiting"

ROOM_ID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
CLIENT_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
QUERY_VERSION = re.compile(r"^[0-9]{1,10}$")
PICTURE_NAME = re.compile(r"^[0-9a-f]{64}$")
"""A picture's name in a room's address: the hex SHA-256 of its bytes."""
PICTURE_TYPES = ((b"\x89PNG\r\n\x1a\n", "image/png"), (b"\xff\xd8\xff", "image/jpeg"))
FIXED = ("id", "type")


class MessageError(ValueError):
    """A request the room refuses, with the HTTP status to answer it with and, where a program
    needs to know more than the status says, the reason."""

    def __init__(self, message: str, status: int = 400, reason: Optional[str] = None):
        super().__init__(message)
        self.status = status
        self.reason = reason


def _refuse_constant(name: str) -> None:
    raise MessageError("%s is not a number in JSON" % name)


def _check_value(value: Any) -> None:
    """Refuses numbers that are not finite, whole numbers a browser cannot hold exactly, and
    nesting deeper than MAX_DEPTH, without
    recursion."""
    # The root counts as level 1: it is the one item of a list that does not count.
    level = [[value]]
    for _ in range(MAX_DEPTH + 1):
        deeper = []
        for container in level:
            for item in container.values() if isinstance(container, dict) else container:
                if isinstance(item, float):
                    if not math.isfinite(item):
                        raise MessageError("a number is too large")
                elif isinstance(item, int):
                    if not -MAX_SAFE_INTEGER <= item <= MAX_SAFE_INTEGER:
                        raise MessageError("a whole number is too large for a browser to read exactly")
                elif isinstance(item, (dict, list)):
                    deeper.append(item)
        if not deeper:
            return
        level = deeper
    raise MessageError("lists and objects nest deeper than %d levels" % MAX_DEPTH)


def decode(body: bytes) -> Any:
    """The JSON of a request's body. Raises MessageError for what is not JSON, and for what
    Python reads but the server could not pass on: NaN, Infinity and -Infinity, which a
    browser refuses to read; a number too large to be one, such as 1e999, which Python reads
    as infinity; a whole number beyond MAX_SAFE_INTEGER, which a browser reads as another
    number; and nesting deeper than MAX_DEPTH, which near Python's own limit can be read
    but not written again inside an event."""
    try:
        value = json.loads(body.decode("utf-8"), parse_constant=_refuse_constant)
    except MessageError:
        raise
    except RecursionError:
        raise MessageError("lists and objects nest deeper than %d levels" % MAX_DEPTH) from None
    except ValueError:
        raise MessageError("not JSON") from None
    _check_value(value)
    return value


_SURROGATE = re.compile("[\ud800-\udfff]")


def _json(value: Any) -> str:
    """Compact JSON that UTF-8 can carry. A request can bring half of a surrogate pair in a
    string, which UTF-8 cannot: it goes out as the escape it came in as, and a browser reads
    it back unchanged. Every other character stays as it is. A number that is not finite is an
    error here and never goes out."""
    text = json.dumps(value, separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    if text.isascii():
        return text
    return _SURROGATE.sub(lambda half: "\\u%04x" % ord(half.group()), text)


def encode(event: Dict[str, Any]) -> str:
    """One event of the event stream."""
    return "data: %s\n\n" % _json(event)


def picture_type(data: bytes) -> Optional[str]:
    """The type of a picture from its first bytes: PNG or JPEG, else None."""
    for start, kind in PICTURE_TYPES:
        if data.startswith(start):
            return kind
    return None


def _jpeg_size(data: bytes) -> Optional[Tuple[int, int]]:
    """The width and height in the first start-of-frame segment of a JPEG, or None."""
    at = 2
    while at + 4 <= len(data):
        if data[at] != 0xFF:
            return None
        marker = data[at + 1]
        if marker == 0xFF:
            at += 1
            continue
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
            at += 2
            continue
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            if at + 9 > len(data):
                return None
            height = int.from_bytes(data[at + 5 : at + 7], "big")
            width = int.from_bytes(data[at + 7 : at + 9], "big")
            return width, height
        at += 2 + int.from_bytes(data[at + 2 : at + 4], "big")
    return None


def declared_size(data: bytes, kind: str) -> Optional[Tuple[int, int]]:
    """The width and height in pixels a PNG or JPEG declares in its header, read without
    decoding it, or None when it declares none. The browser reads them the same way
    (`declaredSize` in web/src/engine/picture.ts)."""
    if kind == "image/png":
        if len(data) < 24:
            return None
        size = (int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big"))
    else:
        size = _jpeg_size(data)
    return size if size and size[0] > 0 and size[1] > 0 else None


def check_picture(name: str, data: bytes) -> str:
    """Checks a picture put under `name` and returns its type; raises MessageError."""
    if not PICTURE_NAME.match(name):
        raise MessageError("a picture's name is the 64 hex digits of its SHA-256 hash")
    if len(data) > MAX_PICTURE:
        raise MessageError("the picture is larger than %d bytes" % MAX_PICTURE, 413)
    kind = picture_type(data)
    if kind is None:
        raise MessageError("a picture is a PNG or a JPEG")
    size = declared_size(data, kind)
    if size is None:
        raise MessageError("the picture does not say how large it is")
    if size[0] * size[1] > MAX_PICTURE_PIXELS:
        raise MessageError("the picture has more than %d pixels" % MAX_PICTURE_PIXELS, 413)
    if hashlib.sha256(data).hexdigest() != name:
        raise MessageError("the picture's bytes do not match its name")
    return kind


def _size(obj: Any) -> int:
    """The bytes of `obj`'s JSON in UTF-8, as a request and a `.malzeit` file carry it. The
    board limit is promised in bytes; a character outside ASCII is two to four of them."""
    text = _json(obj)
    return len(text) if text.isascii() else len(text.encode("utf-8"))


def _is_id(value: Any) -> bool:
    return isinstance(value, str) and 0 < len(value) <= MAX_ID


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _check_object(obj: Any) -> None:
    if not isinstance(obj, dict) or not _is_id(obj.get("id")) or not isinstance(obj.get("type"), str):
        raise MessageError("an object needs a string id and type")


def check_version(version: Any) -> Optional[int]:
    """The malzeit version a browser sent: the highest file format version it can draw, a
    whole number from 1 to MAX_VERSION, or None when it sent none. Raises MessageError for
    anything else. The server compares these numbers and knows nothing else about them."""
    if version is None:
        return None
    if not isinstance(version, int) or isinstance(version, bool) or not 1 <= version <= MAX_VERSION:
        raise MessageError("a version is a whole number from 1 to %d" % MAX_VERSION)
    return version


def version_from_query(text: str) -> Optional[int]:
    """The version in the query of an event stream, as check_version; empty is none sent."""
    if text == "":
        return None
    if not QUERY_VERSION.match(text):
        raise MessageError("a version is a whole number from 1 to %d" % MAX_VERSION)
    return check_version(int(text))


def _sent_no_version() -> MessageError:
    # A page from before the version check knows no 409 and no `outdated`. For a 404 it says
    # that the room is gone and keeps its copy, which is the clearest it can show (design of
    # room-version-check, "A page without a version finds every room gone").
    return MessageError("no such room for a page that sends no version; reload the page", 404)


def _outdated() -> MessageError:
    return MessageError("this room uses a newer malzeit; reload the page", OUTDATED)


def check_name(name: Any) -> str:
    """A screen name: one to 40 characters, not only spaces (rooms spec)."""
    if not isinstance(name, str) or not 0 < len(name) <= MAX_NAME or not name.strip():
        raise MessageError("a screen name has 1 to %d characters, not only spaces" % MAX_NAME)
    return name


def check_objects(objects: Any) -> List[Dict[str, Any]]:
    """The objects of a new room: a list of objects with string ids, each id once."""
    if not isinstance(objects, list):
        raise MessageError("objects must be a list")
    seen = set()
    for obj in objects:
        _check_object(obj)
        if obj["id"] in seen:
            raise MessageError("an id appears twice")
        seen.add(obj["id"])
    return objects


def _check_patch(patch: Any) -> None:
    if not isinstance(patch, dict):
        raise MessageError("a patch must be an object")
    if "add" in patch:
        _check_object(patch["add"])
        index = patch.get("index")
        if index is not None and (not isinstance(index, int) or isinstance(index, bool) or index < 0):
            raise MessageError("an index must be a whole number")
    elif "remove" in patch:
        if not _is_id(patch["remove"]):
            raise MessageError("remove needs an id")
    elif "set" in patch:
        if not _is_id(patch["set"]) or not isinstance(patch.get("props"), dict):
            raise MessageError("set needs an id and props")
    else:
        raise MessageError("a patch adds, removes or sets")


def _is_area(value: Any) -> bool:
    return isinstance(value, dict) and all(_is_number(value.get(k)) for k in "xywh") and value["w"] > 0 and value["h"] > 0


def _check_drawn(picture: Any) -> None:
    """Checks the picture of a board a page drew: a PNG in base64 within the limits, or None."""
    if picture is None:
        return
    if not isinstance(picture, str):
        raise MessageError("a picture is a PNG in base64")
    if len(picture) > MAX_LOOK_BYTES // 3 * 4 + 4:
        raise MessageError("the picture is larger than %d bytes" % MAX_LOOK_BYTES, 413)
    try:
        data = base64.b64decode(picture, validate=True)
    except (binascii.Error, ValueError):
        raise MessageError("a picture is a PNG in base64") from None
    size = declared_size(data, "image/png") if picture_type(data) == "image/png" else None
    if size is None:
        raise MessageError("a picture of the board is a PNG that says how large it is")
    if len(data) > MAX_LOOK_BYTES or max(size) > MAX_LOOK_SIDE:
        raise MessageError("a picture of the board has at most %d bytes and %d pixels a side" % (MAX_LOOK_BYTES, MAX_LOOK_SIDE), 413)


def _check_laser(pieces: Any) -> None:
    """Checks the pieces of trails of the laser pointer in a presence: x, y and age of each point
    after the other."""
    if not isinstance(pieces, list):
        raise MessageError("laser is a list of pieces of trails")
    points = 0
    for piece in pieces:
        if not isinstance(piece, dict) or not _is_number(piece.get("id")) or not isinstance(piece.get("points"), list):
            raise MessageError("a piece of a trail needs a number as its id, and points")
        if len(piece["points"]) % 3 or not all(_is_number(n) for n in piece["points"]):
            raise MessageError("the points of a trail are numbers, x, y and age of each")
        if any(age < 0 for age in piece["points"][2::3]):
            raise MessageError("a point of a trail has no age below 0")
        if not all(isinstance(piece.get(k, True), bool) for k in ("ended", "dropped")):
            raise MessageError("ended and dropped are true or false")
        points += len(piece["points"]) // 3
    if len(pieces) > MAX_TRAILS or points > MAX_TRAIL_POINTS:
        raise MessageError("a message holds at most %d pieces of trails with %d points" % (MAX_TRAILS, MAX_TRAIL_POINTS), 413)


def _presence(client: str, msg: Dict[str, Any]) -> Dict[str, Any]:
    """The presence `msg` of `client` for the others. The room keeps none, so whoever comes later sees
    no trail that was drawn before."""
    event = {"type": "presence", "from": client, "pointer": msg.get("pointer"), "view": msg.get("view"), "editing": msg.get("editing")}
    if msg.get("laser"):
        event["laser"] = [{k: piece[k] for k in ("id", "points", "ended", "dropped") if k in piece} for piece in msg["laser"]]
    return event


def check_message(msg: Any, max_patches: int = MAX_PATCHES, max_objects: int = MAX_OBJECTS) -> Dict[str, Any]:
    """Checks the shape of one message from a browser, a change against `max_patches` and a
    selection against `max_objects`; raises MessageError."""
    if not isinstance(msg, dict):
        raise MessageError("a message must be an object")
    kind = msg.get("type")
    if kind == "change":
        if not _is_id(msg.get("id")) or not isinstance(msg.get("patches"), list):
            raise MessageError("a change needs an id and patches")
        if len(msg["patches"]) > max_patches:
            raise MessageError("a change has more than %d patches" % max_patches, 413, TOO_MANY_PATCHES)
        for patch in msg["patches"]:
            _check_patch(patch)
    elif kind == "progress":
        if not isinstance(msg.get("objects"), list) or not isinstance(msg.get("hidden"), list):
            raise MessageError("progress needs objects and hidden")
        for obj in msg["objects"]:
            _check_object(obj)
        if not all(_is_id(i) for i in msg["hidden"]):
            raise MessageError("hidden needs ids")
    elif kind == "presence":
        pointer, area = msg.get("pointer"), msg.get("view")
        if pointer is not None and not (isinstance(pointer, dict) and all(_is_number(pointer.get(k)) for k in "xy")):
            raise MessageError("a pointer has x and y")
        if area is not None and not (isinstance(area, dict) and all(_is_number(area.get(k)) for k in "xywh")):
            raise MessageError("a view has x, y, w and h")
        editing = msg.get("editing")
        if editing is not None and not _is_id(editing):
            raise MessageError("editing is the id of an object")
        if msg.get("laser") is not None:
            _check_laser(msg["laser"])
    elif kind == "look":
        frame, area = msg.get("frame"), msg.get("area")
        if not _is_id(msg.get("id")):
            raise MessageError("look needs an id")
        if (frame is not None and not _is_id(frame)) or (area is not None and not _is_area(area)) or (frame is not None and area is not None):
            raise MessageError("look takes the id of a frame, or an area with x, y, w and h, or neither")
    elif kind == "drawn":
        missing = msg.get("missing", 0)
        if not _is_id(msg.get("id")) or not isinstance(missing, int) or isinstance(missing, bool) or missing < 0:
            raise MessageError("drawn needs the id of the question and how many objects are missing")
        _check_drawn(msg.get("picture"))
        if msg.get("picture") is not None and not _is_area(msg.get("area")):
            raise MessageError("a picture needs the area it shows")
    elif kind == "selection":
        if not _is_id(msg.get("id")) or not _is_id(msg.get("of")):
            raise MessageError("selection needs an id and the client id of a person")
    elif kind == "told":
        selected = msg.get("selected")
        if not _is_id(msg.get("id")) or not isinstance(selected, list) or not all(_is_id(i) for i in selected):
            raise MessageError("told needs the id of the question and the ids of the selected objects")
        if len(selected) > max_objects:
            raise MessageError("more than %d objects are selected" % max_objects, 413, TOO_MANY_OBJECTS)
    elif kind == "leave":
        pass
    else:
        raise MessageError("unknown message type")
    return msg


class Board:
    """The objects of a room in their drawing order, found by id without searching the board
    (issue #36). The order is kept in short runs of ids, one after the other, and `_run_of` holds
    the run each id is in. So an insert or removal moves the ids of one run and not all those behind
    it, and replacing a full board takes no longer for each object than a small change (issue #571).
    `IndexedObjects` in web/src/engine/patch.ts does the same."""

    def __init__(self, objects: List[Dict[str, Any]]):
        ids = [o["id"] for o in objects]
        self._by_id = dict(zip(ids, objects))
        # No run is empty.
        self._runs = [ids[at : at + RUN] for at in range(0, len(ids), RUN)]
        self._run_of = {i: run for run in self._runs for i in run}

    def __len__(self) -> int:
        return len(self._by_id)

    def get(self, object_id: str) -> Optional[Dict[str, Any]]:
        return self._by_id.get(object_id)

    def objects(self) -> List[Dict[str, Any]]:
        """The objects in drawing order, as a new list."""
        by_id = self._by_id
        return [by_id[i] for run in self._runs for i in run]

    def _add(self, object_id: str, index: Optional[int]) -> None:
        runs = self._runs
        # `_run_of` holds the ids in the order now; `_by_id` follows at the end of `commit`.
        if index is not None and index < len(self._run_of):
            for n, run in enumerate(runs):
                if index <= len(run):
                    run.insert(index, object_id)
                    self._run_of[object_id] = run
                    if len(run) > 2 * RUN:
                        rest = run[RUN:]
                        del run[RUN:]
                        runs.insert(n + 1, rest)
                        self._run_of.update(dict.fromkeys(rest, rest))
                    return
                index -= len(run)
        # On top: without an index, or with one that is not before the end.
        if not runs or len(runs[-1]) >= RUN:
            runs.append([])
        runs[-1].append(object_id)
        self._run_of[object_id] = runs[-1]

    def _remove(self, object_id: str) -> None:
        run = self._run_of.pop(object_id)
        if run[-1] == object_id:  # as when a board is cleared from the top down
            run.pop()
        else:
            run.remove(object_id)
        if not run:
            self._runs.remove(run)

    def plan(self, patches: List[Dict[str, Any]]) -> "Plan":
        """What `patches` would do, applied in order and leaving out those that do not apply,
        by the same rules as the browsers (`applyPatches` in web/src/engine/patch.ts), so that
        every board ends the same: an `add` of an id that is there, and a `set` or `remove`
        of one that is not, do nothing. The board is not changed; `commit` does that."""
        changed: Dict[str, Optional[Dict[str, Any]]] = {}
        steps: List[Tuple[str, Any]] = []
        by_id = self._by_id

        def current(object_id: str) -> Optional[Dict[str, Any]]:
            return changed[object_id] if object_id in changed else by_id.get(object_id)

        for patch in patches:
            if "add" in patch:
                obj = patch["add"]
                if current(obj["id"]) is not None:
                    continue
                changed[obj["id"]] = obj
                steps.append((obj["id"], patch.get("index")))
            elif "remove" in patch:
                if current(patch["remove"]) is None:
                    continue
                changed[patch["remove"]] = None
                steps.append((patch["remove"], _REMOVE))
            else:
                before = current(patch["set"])
                if before is None:
                    continue
                after = dict(before)
                for key, value in patch["props"].items():
                    if key in FIXED:
                        continue
                    if value is None:
                        after.pop(key, None)
                    else:
                        after[key] = value
                changed[patch["set"]] = after
        return Plan(changed, steps)

    def commit(self, plan: "Plan") -> None:
        """Applies a plan made on this board, before any other change."""
        for object_id, index in plan.steps:
            if index is _REMOVE:
                self._remove(object_id)
            else:
                self._add(object_id, index)
        for object_id, obj in plan.changed.items():
            if obj is None:
                self._by_id.pop(object_id, None)
            else:
                self._by_id[object_id] = obj


_REMOVE = object()
RUN = 256
"""How many ids a run of a Board holds at first; one that grows past twice as many is cut in two."""


class Plan:
    """What a change does to a board: each object it adds, changes or removes as it is after
    the change (None for removed), and the adds and removals in order."""

    def __init__(self, changed: Dict[str, Optional[Dict[str, Any]]], steps: List[Tuple[str, Any]]):
        self.changed = changed
        self.steps = steps

    def growth(self) -> int:
        """How many objects the board gains (or loses, below zero)."""
        return sum(-1 if index is _REMOVE else 1 for _, index in self.steps)


def apply_patches(objects: List[Dict[str, Any]], patches: List[Dict[str, Any]]) -> None:
    """Applies `patches` to `objects` in place, as a Board does."""
    board = Board(objects)
    board.commit(board.plan(patches))
    objects[:] = board.objects()


class Stream:
    """The events that wait for one event stream, in order. The room puts them in; the request
    thread of the stream takes them out and writes them to the browser. A browser that stops
    reading, such as a laptop gone to sleep, would collect every event of the room: the stream
    ends when more than `limit` characters would wait besides the largest event (room-server spec, "A
    stream that does not keep up is closed"; ADR-6J34Q7W0). One change can be as large as a board, and
    the bound would end the stream of everyone in the room at once if it counted.

    The length of an event is counted in characters, which is what the memory holds up to the
    few characters outside ASCII.

    While the welcome is written to a slow line, the room goes on putting events. A line that
    takes the board can take as much again in events, so the bound is at least the welcome's
    length until the welcome is out and no more than `limit` waits (room-server spec, "A slow line
    and a large board")."""

    def __init__(self, limit: int = MAX_WAITING):
        self.limit = limit
        self.ended = False
        self.finishing = False
        self.waiting = 0
        # The welcome's length, which the bound allows while it is written and afterwards
        # until the stream has caught up; 0 once it has.
        self.allowance = 0
        self._welcome_taken = False
        self._events: "deque[Tuple[str, int]]" = deque()
        # The sizes that are, or will be once those before them are taken, the largest that waits:
        # each is at least as large as the next. The first is the largest now.
        self._largest: "deque[int]" = deque()
        self._ready = threading.Condition()
        self._hang_up: Optional[Callable[[], None]] = None

    def put(self, data: str, counted: bool = True) -> bool:
        """Adds an event. Returns False when the stream has ended, which it does here if the
        event would bring what waits above the limit. The welcome is not `counted`: it holds
        the whole board, and a large one would end its stream on every try."""
        with self._ready:
            if self.ended or self.finishing:
                return False
            size = len(data) if counted else 0
            if self.waiting + size > max(self.limit + max(size, self._largest[0] if self._largest else 0), self.allowance):
                self._end()
                return False
            while self._largest and self._largest[-1] < size:
                self._largest.pop()
            self._largest.append(size)
            self._events.append((data, size))
            self.waiting += size
            self._ready.notify()
            return True

    def put_welcome(self, data: str) -> bool:
        """Adds the welcome, which is not counted and makes the bound at least its length
        until it has been written and the stream has caught up."""
        with self._ready:
            self.allowance = len(data)
        return self.put(data, counted=False)

    def get(self, timeout: Optional[float] = None) -> Optional[str]:
        """The next event, or None once the stream has ended. Raises queue.Empty when none
        came within `timeout` seconds. The request thread asks for the next event only after
        it wrote the last one, so a call after the welcome means the welcome is out."""
        with self._ready:
            if self._welcome_taken and self.waiting <= self.limit:
                self.allowance = 0
                self._welcome_taken = False
            self._ready.wait_for(lambda: self._events or self.ended or self.finishing, timeout)
            if self._events:
                data, size = self._events.popleft()
                self.waiting -= size
                if self._largest[0] == size:
                    self._largest.popleft()
                if self.allowance and size == 0 and not self._welcome_taken:
                    self._welcome_taken = True
                return data
            if self.ended or self.finishing:
                return None
            raise queue.Empty

    def get_nowait(self) -> Optional[str]:
        return self.get(0)

    def end(self) -> None:
        """Ends the stream: what waited is dropped, and its connection is closed."""
        with self._ready:
            self._end()

    def finish(self) -> None:
        """Ends the stream after the events that wait: they are still taken, then the stream
        gives None, and nothing more is put in."""
        with self._ready:
            self.finishing = True
            self._ready.notify_all()

    def on_end(self, hang_up: Callable[[], None]) -> None:
        """Sets what closes the stream's connection. It is called when the stream ends, at
        once if it already has. The request thread may be blocked in a write to a browser that
        does not read, where no event would reach it."""
        with self._ready:
            self._hang_up = hang_up
            if self.ended:
                hang_up()

    def _end(self) -> None:
        if self.ended:
            return
        self.ended = True
        self._events.clear()
        self._largest.clear()
        self.waiting = 0
        self._ready.notify_all()
        if self._hang_up is not None:
            self._hang_up()


class Person:
    """Someone in a room: their name and colour, the malzeit version their browser sent, their
    open event streams, the ids of the changes of theirs the room has applied, whether their page
    draws pictures of the board for others and tells what is selected in it, and when they last did something."""

    def __init__(self, client: str, name: str, colour: str, version: int):
        self.client = client
        self.name = name
        self.colour = colour
        self.version = version
        self.streams: List[Stream] = []
        self.applied: "deque[str]" = deque(maxlen=REMEMBERED_CHANGES)
        self.left = False
        self.draws = False
        self.selects = False
        self.active = 0.0

    def public(self) -> Dict[str, str]:
        return {"client": self.client, "name": self.name, "colour": self.colour}


class Look:
    """A participant's question for a picture of the board, or for what one person has selected, until it
    is answered (room-server spec, "A picture of the board for a participant" and "A person's selection for a
    participant"). It never holds the answer."""

    def __init__(self, asker: Person, msg: Dict[str, Any]):
        self.id = str(uuid.uuid4())
        self.asker = asker
        self.name = msg["id"]
        """The id the asker gave it."""
        self.what = {k: msg[k] for k in ("frame", "area") if msg.get(k) is not None}
        self.of: Optional[str] = msg["of"] if msg["type"] == "selection" else None
        """The client whose selection is asked for, or None for a picture."""
        self.asked: List[str] = []
        """The clients of the pages asked so far; the last one has its time now."""


class Room:
    """One room: its board, the number of the last change, the highest malzeit version that
    joined it, and the people in it."""

    def __init__(
        self,
        room_id: str,
        objects: List[Dict[str, Any]],
        version: int,
        grace: float,
        picture_limit: int = MAX_ROOM_PICTURES,
        stream_limit: int = MAX_WAITING,
        clock: Callable[[], float] = time.monotonic,
        max_objects: int = MAX_OBJECTS,
        max_patches: int = MAX_PATCHES,
        shortener: Optional[Callable[[str], Optional[str]]] = None,
    ):
        self.id = room_id
        # The most objects of the board and patches of a change (room-server spec, "Limits on a
        # room's board"); the welcome names them, so that the browsers check the same.
        self.max_objects = max_objects
        self.max_patches = max_patches
        self.lock = threading.Lock()
        self.board = Board(objects)
        # The size of each object's JSON, so a change need not encode the whole board again.
        self.sizes = {o["id"]: _size(o) for o in objects}
        self.size = sum(self.sizes.values())
        self.seq = 0
        # The highest malzeit version sent to the room (room-server spec, "A room's malzeit
        # version"): everyone in the room has it.
        self.version = version
        self.people: Dict[str, Person] = {}
        # The applied change ids of the people who left, by client, the one who left first
        # first; given back when the same client joins again, so that a change it sends
        # again is still ignored. At most REMEMBERED_DEPARTED ids together.
        self.departed: "OrderedDict[str, deque[str]]" = OrderedDict()
        self.departed_ids = 0
        self.grace = grace
        # The pictures of the images, by name: their type and bytes. They never change, as a
        # name is the hash of the bytes.
        self.pictures: Dict[str, Tuple[str, bytes]] = {}
        self.picture_bytes = 0
        self.picture_limit = picture_limit
        self.stream_limit = stream_limit
        self.clock = clock
        # Since when nobody is in the room, by `clock`, or None while someone is. A room
        # nobody has joined yet is empty since it was made.
        self.empty_since: Optional[float] = clock()
        # When the room was made, and whether anyone has joined it since (room-server spec, "Which
        # room gives way").
        self.made = self.empty_since
        self.joined = False
        # Makes the room's short link, or None while short links are off (room-server spec,
        # "The short link of a room"). `short_lock` is held while is.gd is asked, so that one
        # request asks and the others wait for its link; it is never taken together with `lock`.
        self.shortener = shortener
        self.short_lock = threading.Lock()
        self.kept_short_link: Optional[str] = None
        # The open questions for a picture of the board or a selection, by id, and when the latest
        # were asked.
        self.looks: Dict[str, Look] = {}
        self.look_times: "deque[float]" = deque(maxlen=LOOKS_A_MINUTE)
        self.look_try = LOOK_TRY
        self.no_short_link_until: Optional[float] = None
        # Set when the server removed the room. A request that found the room just before
        # gets the answer for no room.
        self.closed = False

    @property
    def objects(self) -> List[Dict[str, Any]]:
        """The board's objects in drawing order."""
        return self.board.objects()

    def _check_open(self) -> None:
        if self.closed:
            raise MessageError("no such room", 404)

    def _colour(self) -> str:
        used = {p.colour for p in self.people.values()}
        for colour in COLOURS:
            if colour not in used:
                return colour
        return COLOURS[len(self.people) % len(COLOURS)]

    def _broadcast(self, event: Dict[str, Any], skip: Optional[str] = None) -> None:
        data = encode(event)
        for person in self.people.values():
            if person.client != skip:
                for stream in list(person.streams):
                    if not stream.put(data):
                        # It did not keep up and has ended; the person may connect again.
                        self._detach(person, stream)

    def join(self, client: str, name: str, version: Optional[int], draws: bool = False, selects: bool = False) -> Stream:
        """Opens an event stream for `client`, whose browser draws up to `version`; its first
        event is the welcome with the board. A person who is still in the room, after a short
        drop, keeps their colour. A lower version than the room's is refused; a higher one
        takes the people of lower versions out of the room first (room-server spec, "A newer
        browser raises the room's version"). `draws` says that the page draws pictures of the board
        when asked, `selects` that it tells what is selected in it."""
        if not isinstance(client, str) or not CLIENT_ID.match(client):
            raise MessageError("a client id has 1 to 64 letters, digits, - or _")
        check_name(name)
        version = check_version(version)
        if version is None:
            raise _sent_no_version()
        stream = Stream(self.stream_limit)
        with self.lock:
            self._check_open()
            if version < self.version:
                raise _outdated()
            if version > self.version:
                self.version = version
                self._outdate()
            person = self.people.get(client)
            if person is None:
                person = Person(client, name, self._colour(), version)
                applied = self.departed.pop(client, None)
                if applied is not None:
                    self.departed_ids -= len(applied)
                    person.applied = applied
                self.people[client] = person
                self._broadcast({"type": "joined", **person.public()}, skip=client)
            person.streams.append(stream)
            person.draws = draws
            person.selects = selects
            person.active = self.clock()
            self.empty_since = None
            self.joined = True
            welcome = {
                "type": "welcome",
                "seq": self.seq,
                "objects": self.board.objects(),
                "people": [p.public() for p in self.people.values()],
                "you": person.public(),
                "applied": list(person.applied),
                "limits": {"objects": self.max_objects, "patches": self.max_patches},
            }
            if self.shortener is not None:
                welcome["shortLinks"] = True
            stream.put_welcome(encode(welcome))
        return stream

    def _outdate(self) -> None:
        """Takes everyone whose version is below the room's out of the room: each of their
        streams gets the event `outdated` and ends after it, and the others see them leave.
        A stream whose browser does not read ends for good after the grace period."""
        event = encode({"type": "outdated", "version": self.version})
        older = [p for p in self.people.values() if p.version < self.version]
        # All of them are told before any is removed, so that none hears of another leaving.
        for person in older:
            streams, person.streams = person.streams, []
            for stream in streams:
                stream.put(event, counted=False)
                stream.finish()
                timer = threading.Timer(self.grace, stream.end)
                timer.daemon = True
                timer.start()
        for person in older:
            self._remove(person)

    def close_stream(self, client: str, stream: Stream) -> None:
        """An event stream ended; the person leaves when none is back after the grace period."""
        with self.lock:
            person = self.people.get(client)
            if person is not None:
                self._detach(person, stream)

    def _detach(self, person: Person, stream: Stream) -> None:
        """Takes `stream` from `person`, and starts the grace period if it was their last."""
        if stream not in person.streams:
            return
        person.streams.remove(stream)
        if person.streams:
            return
        self._no_page(person)
        timer = threading.Timer(self.grace, self._leave_if_gone, args=(person,))
        timer.daemon = True
        timer.start()

    def _leave_if_gone(self, person: Person) -> None:
        with self.lock:
            if not person.streams:
                self._remove(person)

    def _remove(self, person: Person) -> None:
        if self.people.get(person.client) is not person:
            return
        del self.people[person.client]
        for stream in person.streams:
            stream.end()
        person.streams = []
        self._no_page(person)
        self._remember(person)
        if not self.people:
            self.empty_since = self.clock()
        self._broadcast({"type": "left", "client": person.client})

    def _remember(self, person: Person) -> None:
        """Keeps the applied change ids of `person`, who left, and forgets the ids of those who
        left first beyond REMEMBERED_DEPARTED."""
        if not person.applied:
            return
        self.departed[person.client] = person.applied
        self.departed_ids += len(person.applied)
        while self.departed_ids > REMEMBERED_DEPARTED:
            _, applied = self.departed.popitem(last=False)
            self.departed_ids -= len(applied)

    def handle(self, client: Any, messages: Any, version: Any) -> None:
        """Takes a batch of messages from `client`, whose browser draws up to `version`, in
        order. Raises MessageError: for a batch of the wrong shape, of which nothing is
        applied, for a version that is missing or lower than the room's, and at a change that
        would make the board too large, which stops the batch there."""
        if not isinstance(messages, list):
            raise MessageError("messages must be a list")
        checked = [check_message(m, self.max_patches, self.max_objects) for m in messages]
        version = check_version(version)
        if version is None:
            raise _sent_no_version()
        with self.lock:
            self._check_open()
            if version < self.version:
                raise _outdated()
            person = self.people.get(client) if isinstance(client, str) else None
            if person is None:
                raise MessageError("not in this room", 403)
            for msg in checked:
                kind = msg["type"]
                # A page in the background answers too, but its user does nothing.
                if kind not in ("drawn", "told"):
                    person.active = self.clock()
                if kind == "change":
                    self._change(person, msg)
                elif kind == "progress":
                    self._broadcast({"type": "progress", "from": client, "objects": msg["objects"], "hidden": msg["hidden"]}, skip=client)
                elif kind == "presence":
                    self._broadcast(_presence(client, msg), skip=client)
                elif kind in ("look", "selection"):
                    self._look(person, msg)
                elif kind == "drawn":
                    self._drawn(person, msg)
                elif kind == "told":
                    self._told(person, msg)
                elif kind == "leave":
                    self._remove(person)
                    return

    # --- pictures of the board (ADR-6HZYZN9P) and selections (ADR-6J3ZCCPQ), under the lock --

    def _tell(self, person: Person, event: Dict[str, Any]) -> None:
        data = encode(event)
        for stream in list(person.streams):
            if not stream.put(data):
                self._detach(person, stream)

    def _look(self, person: Person, msg: Dict[str, Any]) -> None:
        if not person.streams:
            raise MessageError("there is no event stream to send the answer to")
        now = self.clock()
        if any(look.asker is person for look in self.looks.values()):
            raise MessageError("your last question for a picture or a selection is still open", 429)
        full = len(self.look_times) == LOOKS_A_MINUTE and now - self.look_times[0] < 60.0
        if len(self.looks) >= MAX_LOOKS or full:
            raise MessageError("too many pictures and selections are being asked for; try again in a minute", 429)
        self.look_times.append(now)
        look = Look(person, msg)
        self.looks[look.id] = look
        self._ask_page(look)

    def _ask_page(self, look: Look) -> None:
        """Asks the next page for the picture, or the one page for its selection, or ends the question
        when there is none."""
        pages = [
            p for p in self.people.values()
            if p.streams and p.client not in look.asked and (p.draws if look.of is None else p.selects and p.client == look.of)
        ]
        if not pages or len(look.asked) >= LOOK_PAGES:
            del self.looks[look.id]
            self._tell(look.asker, {"type": "picture" if look.of is None else "selected", "id": look.name, "why": "no-answer" if look.asked else "nobody"})
            return
        page = max(pages, key=lambda p: p.active)
        look.asked.append(page.client)
        timer = threading.Timer(self.look_try, self._page_is_late, args=(look, page.client))
        timer.daemon = True
        timer.start()
        # A page whose stream ends here is gone, and `_no_page` asks the next.
        self._tell(page, {"type": "draw" if look.of is None else "tell", "id": look.id, **look.what})

    def _page_is_late(self, look: Look, client: str) -> None:
        with self.lock:
            if self.looks.get(look.id) is look and look.asked[-1] == client:
                self._ask_page(look)

    def _no_page(self, person: Person) -> None:
        """`person` has no event stream any more: what they asked for is dropped, and what their
        page was to draw goes to the next."""
        for look in list(self.looks.values()):
            # Asking a page can find that one gone too, which ends further questions.
            if look.id not in self.looks:
                continue
            if look.asker is person:
                del self.looks[look.id]
            elif look.asked[-1] == person.client:
                self._ask_page(look)

    def _drawn(self, person: Person, msg: Dict[str, Any]) -> None:
        look = self.looks.get(msg["id"])
        # Too late, or not asked: a page cannot know the first, so neither is an error.
        if look is None or look.of is not None or person.client not in look.asked:
            return
        if msg.get("picture") is None:
            if look.asked[-1] == person.client:
                self._ask_page(look)
            return
        del self.looks[look.id]
        self._tell(look.asker, {"type": "picture", "id": look.name, "picture": msg["picture"], "area": msg["area"], "missing": msg.get("missing", 0)})
        self._broadcast({"type": "looked", "from": look.asker.client}, skip=look.asker.client)

    def _told(self, person: Person, msg: Dict[str, Any]) -> None:
        look = self.looks.get(msg["id"])
        if look is None or look.of != person.client:
            return
        del self.looks[look.id]
        self._tell(look.asker, {"type": "selected", "id": look.name, "selected": msg["selected"]})
        # Nobody else hears of it (presence spec, "Who asked for your selection").
        self._tell(person, {"type": "looked", "from": look.asker.client, "selection": True})

    def _change(self, person: Person, msg: Dict[str, Any]) -> None:
        if msg["id"] in person.applied:
            return
        plan = self.board.plan(msg["patches"])
        if len(self.board) + plan.growth() > self.max_objects:
            raise MessageError("the board would hold more than %d objects" % self.max_objects, 413, TOO_MANY_OBJECTS)
        sizes = {i: _size(o) for i, o in plan.changed.items() if o is not None}
        size = self.size - sum(self.sizes.get(i, 0) for i in plan.changed) + sum(sizes.values())
        if size > MAX_BOARD:
            raise MessageError("the board would be larger than %d bytes" % MAX_BOARD, 413, BOARD_TOO_LARGE)
        self.board.commit(plan)
        self.size = size
        for i in plan.changed:
            self.sizes.pop(i, None)
        self.sizes.update(sizes)
        self.seq += 1
        person.applied.append(msg["id"])
        self._broadcast({"type": "change", "seq": self.seq, "from": person.client, "id": msg["id"], "patches": msg["patches"]})

    def put_picture(self, name: str, data: bytes) -> None:
        """Takes the picture `name` (room-server spec, "Room pictures"). One the room has already
        succeeds without counting twice. Raises MessageError for a wrong name, type or hash,
        a picture too large, and a room whose pictures would pass the limit."""
        # The hash is worked out outside the lock: it takes a moment for 4 MB.
        kind = check_picture(name, data)
        with self.lock:
            self._check_open()
            if name in self.pictures:
                return
            if self.picture_bytes + len(data) > self.picture_limit:
                raise MessageError("the room's pictures would be larger than %d bytes" % self.picture_limit, 413)
            self.pictures[name] = (kind, data)
            self.picture_bytes += len(data)

    def picture(self, name: str) -> Optional[Tuple[str, bytes]]:
        """The type and bytes of the picture `name`, or None if the room does not have it."""
        with self.lock:
            return None if self.closed else self.pictures.get(name)

    def short_link(self, link: str) -> Optional[str]:
        """The room's short link: the one it has, or else one made for `link`, the room's own
        address. None when is.gd gives none; the room asks again after SHORT_LINK_RETRY."""
        if self.shortener is None:
            return None
        with self.short_lock:
            waiting = self.no_short_link_until is not None and self.clock() < self.no_short_link_until
            if self.kept_short_link is None and not waiting:
                self.kept_short_link = self.shortener(link)
                self.no_short_link_until = self.clock() + SHORT_LINK_RETRY
            return self.kept_short_link

    def close_if_empty(self, since: Optional[float] = None) -> bool:
        """Closes the room for good if nobody is in it, and with `since` only if nobody has
        been in it after that time. Returns whether the room is closed. Under the room's lock,
        so that no one joins a room that is being removed."""
        with self.lock:
            if self.closed:
                return True
            if self.people or self.empty_since is None:
                return False
            if since is not None and self.empty_since > since:
                return False
            self.closed = True
            return True

    def close(self) -> None:
        """Ends every event stream of the room."""
        with self.lock:
            for person in self.people.values():
                for stream in person.streams:
                    stream.end()


class Rooms:
    """All rooms of the server, by id. Nothing is written to disk: when the server stops, the
    rooms are gone (room-server spec, "Rooms in memory"). A room nobody has been in for `expiry`
    seconds is removed, and at `max_rooms` a new room takes the place of the room that has
    been empty longest ("Empty rooms expire", "A limit on the number of rooms"). The times
    come from `clock`."""

    def __init__(
        self,
        grace: float = GRACE,
        keepalive: float = KEEPALIVE,
        picture_limit: int = MAX_ROOM_PICTURES,
        expiry: float = EXPIRY,
        max_rooms: int = MAX_ROOMS,
        stream_limit: int = MAX_WAITING,
        clock: Callable[[], float] = time.monotonic,
        max_objects: int = MAX_OBJECTS,
        max_patches: int = MAX_PATCHES,
        fresh: float = FRESH,
        max_unjoined: int = MAX_UNJOINED,
        shortener: Optional[Callable[[str], Optional[str]]] = None,
    ):
        self.grace = grace
        self.fresh = fresh
        self.max_unjoined = max_unjoined
        self.max_objects = max_objects
        self.max_patches = max_patches
        self.keepalive = keepalive
        self.picture_limit = picture_limit
        self.expiry = expiry
        self.max_rooms = max_rooms
        self.stream_limit = stream_limit
        self.clock = clock
        # Asks is.gd for a room's short link; None, the default, switches short links off.
        self.shortener = shortener
        self._rooms: Dict[str, Room] = {}
        # Taken before a room's lock, never after it.
        self._lock = threading.Lock()

    def __len__(self) -> int:
        with self._lock:
            return len(self._rooms)

    def create(self, objects: Any, version: Any) -> Room:
        """Makes a room with `objects` for a browser that draws up to `version`. Raises
        MessageError: for objects of the wrong shape, a board too large, a version that is
        missing (409), and with status 503 at the limit when every room has someone in it."""
        objects = check_objects(objects)
        version = check_version(version)
        if version is None:
            raise MessageError("this page is from an older malzeit and sends no version; reload the page", OUTDATED)
        if _size(objects) > MAX_BOARD:
            raise MessageError("the board is larger than %d bytes" % MAX_BOARD, 413, BOARD_TOO_LARGE)
        if len(objects) > self.max_objects:
            raise MessageError("the board holds more than %d objects" % self.max_objects, 413, TOO_MANY_OBJECTS)
        room = Room(
            str(uuid.uuid4()), objects, version, self.grace, self.picture_limit, self.stream_limit, self.clock,
            self.max_objects, self.max_patches, self.shortener,
        )
        with self._lock:
            self._sweep()
            unjoined = sum(1 for r in self._rooms.values() if not r.joined)
            if unjoined >= self.max_unjoined and not self._evict(only_unjoined=True):
                raise MessageError(
                    "%d rooms on this server were made in the last minute and nobody has joined them; "
                    "try again in a minute" % self.max_unjoined,
                    503,
                    ROOMS_WAITING,
                )
            while len(self._rooms) >= self.max_rooms:
                if not self._evict():
                    # A room nobody has joined yet gives way within the minute; a room in use does not.
                    waiting = any(not r.joined for r in self._rooms.values())
                    raise MessageError(
                        "every room this server can hold is in use or was just made; try again in a minute",
                        503,
                        ROOMS_WAITING if waiting else ROOMS_IN_USE,
                    )
            self._rooms[room.id] = room
        return room

    def get(self, room_id: str) -> Optional[Room]:
        with self._lock:
            room = self._rooms.get(room_id)
            if room is not None and self._expired(room):
                del self._rooms[room_id]
                return None
            return room

    def sweep(self) -> int:
        """Removes the rooms that have expired and returns how many. `get` and `create` do it
        for the rooms they meet; the server calls this now and then for the rest."""
        with self._lock:
            return self._sweep()

    def _sweep(self) -> int:
        gone = [room_id for room_id, room in self._rooms.items() if self._expired(room)]
        for room_id in gone:
            del self._rooms[room_id]
        return len(gone)

    def _expired(self, room: Room) -> bool:
        """Whether nobody has been in `room` for the expiry time; the room is closed then."""
        # Read without the room's lock, so that a room in use costs nothing here.
        since = room.empty_since
        if since is None or self.clock() - since < self.expiry:
            return False
        return room.close_if_empty(since)

    def _evict(self, only_unjoined: bool = False) -> bool:
        """Removes one room with nobody in it (room-server spec, "Which room gives way"): a room
        nobody ever joined, the one made first, but none in its first `fresh` seconds; else,
        unless `only_unjoined`, the room that has been empty longest. False when no room may
        go."""
        now = self.clock()
        # The rooms in the order they were made, which decides between equal times.
        unjoined: List[Tuple[float, int, str]] = []
        left: List[Tuple[float, int, str]] = []
        for order, (room_id, room) in enumerate(self._rooms.items()):
            # Each value is read once: a room may be joined while this runs, and
            # close_if_empty checks again under the room's lock.
            since = room.empty_since
            if since is None:
                continue
            if not room.joined:
                if now - room.made >= self.fresh:
                    unjoined.append((room.made, order, room_id))
            elif not only_unjoined:
                left.append((since, order, room_id))
        for _, _, room_id in sorted(unjoined) + sorted(left):
            if self._rooms[room_id].close_if_empty():
                del self._rooms[room_id]
                return True
        return False

    def close(self) -> None:
        with self._lock:
            rooms = list(self._rooms.values())
        for room in rooms:
            room.close()
