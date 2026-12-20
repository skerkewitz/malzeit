"""Rooms: boards that several people change at the same time, kept in memory while the server
runs (rooms, shared-board and server specs; design of add-collaboration).

The server puts every change of a room in one order and numbers it; every browser applies the
changes in that order, so all boards end the same. A change is a list of patches (see
web/src/engine/patch.ts, whose rules `apply_patches` follows): add an object, remove one, or
set some properties of one. Work in progress and pointers are passed on to the others as they
are; they never touch the board.
"""

from __future__ import annotations

import hashlib
import json
import math
import queue
import re
import threading
import uuid
from collections import deque
from typing import Any, Dict, List, Optional, Tuple

# Eight colours that differ from each other and carry white text (rooms spec, "Screen names
# and colours").
COLOURS = ["#e03131", "#1971c2", "#2f9e44", "#e8590c", "#9c36b5", "#0c8599", "#c2255c", "#846358"]

MAX_REQUEST = 4 * 1024 * 1024
"""The largest request body, in bytes: far above a batch of a drawn board's changes."""
MAX_PICTURE = MAX_REQUEST
"""The largest picture of an image, in bytes (images spec, "Limits on room pictures")."""
MAX_ROOM_PICTURES = 100 * 1024 * 1024
"""The most bytes of pictures one room holds."""
MAX_BOARD = 20 * 1024 * 1024
"""The largest board, in bytes of JSON: far above what a drawn board needs."""
MAX_DEPTH = 32
"""How deep the lists and objects of a request nest at most: far above what a board needs."""
MAX_NAME = 40
MAX_ID = 100
REMEMBERED_CHANGES = 1000
"""How many change ids per person the room remembers, to ignore one that is sent again."""
GRACE = 10.0
"""Seconds a person stays in the room after their event stream closed, so that a reconnect
after a short drop keeps their colour and does not show as leaving and joining."""
KEEPALIVE = 15.0
"""Seconds between comment lines on a quiet event stream, so that nothing closes it."""

ROOM_ID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
CLIENT_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
PICTURE_NAME = re.compile(r"^[0-9a-f]{64}$")
"""A picture's name in a room's address: the hex SHA-256 of its bytes."""
PICTURE_TYPES = ((b"\x89PNG\r\n\x1a\n", "image/png"), (b"\xff\xd8\xff", "image/jpeg"))
FIXED = ("id", "type")


class MessageError(ValueError):
    """A request the room refuses, with the HTTP status to answer it with."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def _refuse_constant(name: str) -> None:
    raise MessageError("%s is not a number in JSON" % name)


def _check_value(value: Any) -> None:
    """Refuses numbers that are not finite and nesting deeper than MAX_DEPTH, without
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
    as infinity; and nesting deeper than MAX_DEPTH, which near Python's own limit can be read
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


def _json(value: Any) -> str:
    """Compact JSON in ASCII. A request can bring any string, also half of a surrogate pair,
    which UTF-8 cannot carry: escaped, it reaches the browsers as it came. A number that is
    not finite is an error here and never goes out."""
    return json.dumps(value, separators=(",", ":"), allow_nan=False)


def encode(event: Dict[str, Any]) -> str:
    """One event of the event stream."""
    return "data: %s\n\n" % _json(event)


def picture_type(data: bytes) -> Optional[str]:
    """The type of a picture from its first bytes: PNG or JPEG, else None."""
    for start, kind in PICTURE_TYPES:
        if data.startswith(start):
            return kind
    return None


def check_picture(name: str, data: bytes) -> str:
    """Checks a picture put under `name` and returns its type; raises MessageError."""
    if not PICTURE_NAME.match(name):
        raise MessageError("a picture's name is the 64 hex digits of its SHA-256 hash")
    if len(data) > MAX_PICTURE:
        raise MessageError("the picture is larger than %d bytes" % MAX_PICTURE, 413)
    kind = picture_type(data)
    if kind is None:
        raise MessageError("a picture is a PNG or a JPEG")
    if hashlib.sha256(data).hexdigest() != name:
        raise MessageError("the picture's bytes do not match its name")
    return kind


def _size(obj: Any) -> int:
    """The bytes of `obj` as the server sends it: a character outside ASCII counts as its
    escape, 6 bytes, or 12 beyond the Basic Multilingual Plane."""
    return len(_json(obj))


def _is_id(value: Any) -> bool:
    return isinstance(value, str) and 0 < len(value) <= MAX_ID


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _check_object(obj: Any) -> None:
    if not isinstance(obj, dict) or not _is_id(obj.get("id")) or not isinstance(obj.get("type"), str):
        raise MessageError("an object needs a string id and type")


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


def check_message(msg: Any) -> Dict[str, Any]:
    """Checks the shape of one message from a browser; raises MessageError."""
    if not isinstance(msg, dict):
        raise MessageError("a message must be an object")
    kind = msg.get("type")
    if kind == "change":
        if not _is_id(msg.get("id")) or not isinstance(msg.get("patches"), list):
            raise MessageError("a change needs an id and patches")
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
    elif kind == "leave":
        pass
    else:
        raise MessageError("unknown message type")
    return msg


def apply_patches(objects: List[Dict[str, Any]], patches: List[Dict[str, Any]]) -> None:
    """Applies `patches` to `objects` in place, leaving out those that do not apply, by the same
    rules as the browsers, so that every board ends the same."""
    for patch in patches:
        if "add" in patch:
            obj = patch["add"]
            if any(o["id"] == obj["id"] for o in objects):
                continue
            index = patch.get("index")
            if index is None or index >= len(objects):
                objects.append(obj)
            else:
                objects.insert(index, obj)
        elif "remove" in patch:
            for i, o in enumerate(objects):
                if o["id"] == patch["remove"]:
                    del objects[i]
                    break
        else:
            for i, o in enumerate(objects):
                if o["id"] == patch["set"]:
                    changed = dict(o)
                    for key, value in patch["props"].items():
                        if key in FIXED:
                            continue
                        if value is None:
                            changed.pop(key, None)
                        else:
                            changed[key] = value
                    objects[i] = changed
                    break


class Person:
    """Someone in a room: their name and colour, their open event streams, and the ids of the
    changes of theirs the room has applied."""

    def __init__(self, client: str, name: str, colour: str):
        self.client = client
        self.name = name
        self.colour = colour
        self.streams: List["queue.Queue[Optional[str]]"] = []
        self.applied: "deque[str]" = deque(maxlen=REMEMBERED_CHANGES)
        self.left = False

    def public(self) -> Dict[str, str]:
        return {"client": self.client, "name": self.name, "colour": self.colour}


class Room:
    """One room: its board, the number of the last change, and the people in it."""

    def __init__(self, room_id: str, objects: List[Dict[str, Any]], grace: float, picture_limit: int = MAX_ROOM_PICTURES):
        self.id = room_id
        self.lock = threading.Lock()
        self.objects = list(objects)
        # The size of each object's JSON, so a change need not encode the whole board again.
        self.sizes = {o["id"]: _size(o) for o in objects}
        self.size = sum(self.sizes.values())
        self.seq = 0
        self.people: Dict[str, Person] = {}
        self.grace = grace
        # The pictures of the images, by name: their type and bytes. They never change, as a
        # name is the hash of the bytes.
        self.pictures: Dict[str, Tuple[str, bytes]] = {}
        self.picture_bytes = 0
        self.picture_limit = picture_limit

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
                for stream in person.streams:
                    stream.put(data)

    def join(self, client: str, name: str) -> "queue.Queue[Optional[str]]":
        """Opens an event stream for `client`; its first event is the welcome with the board.
        A person who is still in the room, after a short drop, keeps their colour."""
        if not isinstance(client, str) or not CLIENT_ID.match(client):
            raise MessageError("a client id has 1 to 64 letters, digits, - or _")
        check_name(name)
        stream: "queue.Queue[Optional[str]]" = queue.Queue()
        with self.lock:
            person = self.people.get(client)
            if person is None:
                person = Person(client, name, self._colour())
                self.people[client] = person
                self._broadcast({"type": "joined", **person.public()}, skip=client)
            person.streams.append(stream)
            stream.put(
                encode(
                    {
                        "type": "welcome",
                        "seq": self.seq,
                        "objects": self.objects,
                        "people": [p.public() for p in self.people.values()],
                        "you": person.public(),
                        "applied": list(person.applied),
                    }
                )
            )
        return stream

    def close_stream(self, client: str, stream: "queue.Queue[Optional[str]]") -> None:
        """An event stream ended; the person leaves when none is back after the grace period."""
        with self.lock:
            person = self.people.get(client)
            if person is None or stream not in person.streams:
                return
            person.streams.remove(stream)
            if person.streams:
                return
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
            stream.put(None)
        person.streams = []
        self._broadcast({"type": "left", "client": person.client})

    def handle(self, client: Any, messages: Any) -> None:
        """Takes a batch of messages from `client`, in order. Raises MessageError: for a batch
        of the wrong shape, of which nothing is applied, and at a change that would make the
        board too large, which stops the batch there."""
        if not isinstance(messages, list):
            raise MessageError("messages must be a list")
        checked = [check_message(m) for m in messages]
        with self.lock:
            person = self.people.get(client) if isinstance(client, str) else None
            if person is None:
                raise MessageError("not in this room", 403)
            for msg in checked:
                kind = msg["type"]
                if kind == "change":
                    self._change(person, msg)
                elif kind == "progress":
                    self._broadcast({"type": "progress", "from": client, "objects": msg["objects"], "hidden": msg["hidden"]}, skip=client)
                elif kind == "presence":
                    self._broadcast({"type": "presence", "from": client, "pointer": msg.get("pointer"), "view": msg.get("view")}, skip=client)
                elif kind == "leave":
                    self._remove(person)
                    return

    def _change(self, person: Person, msg: Dict[str, Any]) -> None:
        if msg["id"] in person.applied:
            return
        objects = list(self.objects)
        apply_patches(objects, msg["patches"])
        touched = {p["add"]["id"] if "add" in p else p.get("remove") or p.get("set") for p in msg["patches"]}
        by_id = {o["id"]: o for o in objects}
        sizes = {i: _size(by_id[i]) for i in touched if i in by_id}
        size = self.size - sum(self.sizes.get(i, 0) for i in touched) + sum(sizes.values())
        if size > MAX_BOARD:
            raise MessageError("the board would be larger than %d bytes" % MAX_BOARD, 413)
        self.objects = objects
        self.size = size
        for i in touched:
            self.sizes.pop(i, None)
        self.sizes.update(sizes)
        self.seq += 1
        person.applied.append(msg["id"])
        self._broadcast({"type": "change", "seq": self.seq, "from": person.client, "id": msg["id"], "patches": msg["patches"]})

    def put_picture(self, name: str, data: bytes) -> None:
        """Takes the picture `name` (server spec, "Room pictures"). One the room has already
        succeeds without counting twice. Raises MessageError for a wrong name, type or hash,
        a picture too large, and a room whose pictures would pass the limit."""
        # The hash is worked out outside the lock: it takes a moment for 4 MB.
        kind = check_picture(name, data)
        with self.lock:
            if name in self.pictures:
                return
            if self.picture_bytes + len(data) > self.picture_limit:
                raise MessageError("the room's pictures would be larger than %d bytes" % self.picture_limit, 413)
            self.pictures[name] = (kind, data)
            self.picture_bytes += len(data)

    def picture(self, name: str) -> Optional[Tuple[str, bytes]]:
        """The type and bytes of the picture `name`, or None if the room does not have it."""
        with self.lock:
            return self.pictures.get(name)

    def close(self) -> None:
        """Ends every event stream of the room."""
        with self.lock:
            for person in self.people.values():
                for stream in person.streams:
                    stream.put(None)


class Rooms:
    """All rooms of the server, by id. Nothing is written to disk: when the server stops, the
    rooms are gone (server spec, "Rooms in memory")."""

    def __init__(self, grace: float = GRACE, keepalive: float = KEEPALIVE, picture_limit: int = MAX_ROOM_PICTURES):
        self.grace = grace
        self.keepalive = keepalive
        self.picture_limit = picture_limit
        self._rooms: Dict[str, Room] = {}
        self._lock = threading.Lock()

    def create(self, objects: Any) -> Room:
        objects = check_objects(objects)
        if _size(objects) > MAX_BOARD:
            raise MessageError("the board is larger than %d bytes" % MAX_BOARD, 413)
        room = Room(str(uuid.uuid4()), objects, self.grace, self.picture_limit)
        with self._lock:
            self._rooms[room.id] = room
        return room

    def get(self, room_id: str) -> Optional[Room]:
        with self._lock:
            return self._rooms.get(room_id)

    def close(self) -> None:
        with self._lock:
            rooms = list(self._rooms.values())
        for room in rooms:
            room.close()
