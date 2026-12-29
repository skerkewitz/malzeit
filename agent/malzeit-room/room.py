#!/usr/bin/env python3
"""Take part in a malzeit room from the command line: made for a coding agent (room-agent spec).

    python3 room.py join <room link> --name Claude     stays in the room; run it in the background
    python3 room.py read [--type note] [--full] [--relative]
                                                       the people and the board as JSON
    python3 room.py read --changes [--full] [--relative]
                                                       only what others changed since the last read, and who
    python3 room.py change <file or -> [--free]        add, set and remove objects, as one step; images from files too
    python3 room.py change <file or -> --try           only say how large texts would be and what would look wrong
    python3 room.py look [file] [--frame ...]          a picture of the board, as a PNG file
    python3 room.py selection <name> [--full] [--relative]
                                                       what the person of that screen name has selected
    python3 room.py point <object> ... [--seconds 5]   shows the people an object, or a place with --at X Y
    python3 room.py undo                               take back the last change
    python3 room.py leave

SKILL.md beside this file says how an agent uses it. Python 3.9 or later, nothing else.

`join` holds the connection to the room. The other commands reach it at a port of this machine,
which it writes into a file only this user can read, with a key that every command has to send.
"""

from __future__ import annotations

import argparse
import base64
import contextlib
import functools
import hmac
import json
import math
import os
import re
import secrets
import select
import shutil
import signal
import socket
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any, Callable

import about
import pictures
from advice import estimate, only_moved, warnings
from board import Prepared, Refused, apply_patches, frame_around, holders, in_order, left_after_undo, left_by_agent, named, prepare, relative_to, shown, steps_of, taking_back
from objects import TYPES, VERSION
from pictures import Picture
from pointing import LONGEST, SECONDS, SEND_EVERY, SHORTEST, TOGETHER, Leg, Target, seconds_for, target_at, target_of
from since import Since, not_the_agents, told

LINK = re.compile(r"(https?://[^/?#\s]+)/r/([0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12})/?(?:[?#].*)?")
MARK = " (AI)"
MAX_NAME = 40
"""The most characters of a screen name (rooms spec, "Screen names and colours")."""
SILENCE = 40.0
"""Seconds without a byte after which the connection counts as lost: the server sends a line
every 15."""
WAIT = 10.0
"""Seconds a command waits for the room: to be connected, and to see its own change come back."""
UPLOAD_WAIT = 60.0
"""Seconds one picture may take to the room, over a slow line."""
RETRY = (0.5, 1.0, 2.0, 5.0, 10.0)
"""Seconds between the tries to connect again; the last one repeats."""
LOOK_WAIT = 30.0
"""Seconds `look` and `selection` wait for the answer: longer than the server takes to ask three pages."""
NO_PICTURE = {
    "nobody": "nobody in the room has it open in a browser that can draw a picture; ask your user to open the room's link (or to reload it), and try again",
    "no-answer": "no open malzeit tab in the room drew the picture in time; ask your user to bring theirs to the front, and try again",
}
NO_SELECTION = {
    "nobody": "%s's malzeit cannot tell what is selected: the page is gone or from an older malzeit; ask your user to open the room's link again (or to reload it), and try again",
    "no-answer": "%s's malzeit did not answer in time, so what is selected is not known; ask your user to bring its tab to the front, and try again",
}
TAKE_AWAY = 10.0
"""Seconds the tool tries to take its pointer away: by then the server counts an agent it does not hear as gone."""
BROKEN_OFF = "the pointing was broken off"
MAX_COMMAND = 32 * 1024 * 1024
"""The largest command in bytes: above the largest request a room takes."""

# A room is on this machine or in the network, never behind the proxy for the internet.
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def screen_name(name: str) -> str:
    """`name` marked as an AI's, within the length of a screen name (room-agent spec, "People can
    tell the agent")."""
    name = name.strip()
    if name.endswith(MARK.strip()):
        name = name[: -len(MARK.strip())].strip()
    return (name or "Agent")[: MAX_NAME - len(MARK)].rstrip() + MARK


def say(text: str) -> None:
    print(text, flush=True)


class Session:
    """The agent's place in a room: the connection, the board as it is, and its own changes."""

    def __init__(self, link: str, name: str):
        match = LINK.fullmatch(link.strip())
        if not match:
            raise Refused("this is no room link; it looks like http://<address>/r/<id> (Share in malzeit shows it)")
        self.api = "%s/api/rooms/%s" % (match.group(1), match.group(2).lower())
        self.name = screen_name(name)
        self.client = str(uuid.uuid4())
        self.board: list[dict[str, Any]] = []
        self.people: dict[str, str] = {}
        self.views: dict[str, dict[str, float]] = {}
        """What each person sees, whoever moved last at the end."""
        self.applied: set[str] = set()
        self.names: dict[str, str] = {}
        """The id of each object the agent gave a name, by the name. They never leave the tool."""
        self.own: dict[str, dict[str, Any]] = {}
        """The objects the agent added, as its own changes left them: what differs now is somebody else's."""
        self.history: list[tuple[list[Any], dict[str, str], dict[str, dict[str, Any]]]] = []
        """The agent's changes: what each did to the objects, and the ids that its names had and what
        `own` was before."""
        self.since: Since | None = None
        """What others changed since the agent last read the whole board; None before it has."""
        self.makers: dict[str, str | None] = {}
        """Who added the objects that others added while the agent was in the room."""
        self.sent: dict[str, list[dict[str, Any]]] = {}
        """The agent's changes that have not come back from the room, by their ids."""
        self.uploaded: set[str] = set()
        """The names of the pictures the agent put into the room, which keeps them."""
        self.connected = False
        self.drops = 0
        """How often the connection was lost."""
        self.over: str | None = None
        """Why the stay ended, "" when the agent left; None while it lasts."""
        self.changed = threading.Condition()
        self.command = threading.Lock()
        self.looking = threading.Lock()
        self.pointing = threading.Lock()
        self.trails = 0
        """The number of the last trail."""
        self.awaited: str | None = None
        """The picture or the selection a command waits for, by the id of its question."""
        self.arrived: dict[str, Any] | None = None
        self.folder: Path | None = None
        """Where the pictures lie that got no file of their own; it goes when the stay ends."""
        self.looks = 0

    # --- the connection ------------------------------------------------------------------

    def end(self, why: str) -> None:
        with self.changed:
            if self.over is None:
                self.over = why
            self.connected = False
            self.changed.notify_all()

    def listen(self) -> None:
        """Follows the room until the stay is over, and connects again after a drop."""
        tries = 0
        joined = False
        while self.over is None:
            try:
                query = urllib.parse.urlencode({"client": self.client, "name": self.name, "version": VERSION})
                with OPENER.open("%s/events?%s" % (self.api, query), timeout=SILENCE) as stream:
                    for line in stream:
                        if line.startswith(b"data: "):
                            self.take(json.loads(line[6:].decode("utf-8")))
                            joined, tries = True, 0
                        if self.over is not None:
                            return
                why = "the server closed the connection"
            except urllib.error.HTTPError as error:
                error.close()
                if error.code == 404:
                    return self.end("the room no longer exists" if joined else "there is no room at this link (any more)")
                if error.code == 409:
                    return self.end(self.too_old())
                why = "the server answered %d" % error.code
                if not joined and error.code < 500:
                    return self.end(why)
            except (OSError, ValueError) as error:
                why = str(getattr(error, "reason", error))
                if not joined:
                    return self.end("the server cannot be reached: %s" % why)
            with self.changed:
                lost, self.connected = self.connected, False
                self.drops += 1
                self.changed.notify_all()
            if lost:
                say("connection lost (%s); trying again" % why)
            time.sleep(RETRY[min(tries, len(RETRY) - 1)])
            tries += 1

    @staticmethod
    def too_old() -> str:
        return "the room uses a newer malzeit than this tool (file format %d); take the tool from that malzeit's release" % VERSION

    def take(self, event: dict[str, Any]) -> None:
        """Takes one event of the room."""
        kind = event.get("type")
        if kind == "outdated":
            return self.end(self.too_old())
        with self.changed:
            if kind == "welcome":
                self.catch_up(event["objects"], event["applied"])
                self.people = {p["client"]: p["name"] for p in event["people"]}
                self.views = {c: v for c, v in self.views.items() if c in self.people}
                self.applied.update(event["applied"])
                self.connected = True
                others = ", ".join(self.others()) or "nobody else"
                say("in the room as %s, with %s; %d objects on the board" % (self.name, others, len(in_order(self.board))))
            elif kind == "change":
                mine = event["from"] == self.client
                self.follow(event["patches"], mine, self.people.get(event["from"]))
                if mine:
                    self.applied.add(event["id"])
                    self.sent.pop(event["id"], None)
            elif kind == "joined":
                self.people[event["client"]] = event["name"]
            elif kind == "left":
                self.people.pop(event["client"], None)
                self.views.pop(event["client"], None)
            elif kind == "presence" and event.get("view") and event["view"] != self.views.get(event["from"]):
                self.views.pop(event["from"], None)
                self.views[event["from"]] = event["view"]
            elif kind in ("picture", "selected") and event["id"] == self.awaited:
                self.arrived = event
            self.changed.notify_all()

    def follow(self, patches: list[dict[str, Any]], mine: bool, who: str | None = None) -> None:
        """Applies one change to the board, the agent's own or one by `who`."""
        before, self.board = self.board, apply_patches(self.board, patches)
        if not mine:
            for patch in patches:
                if "add" in patch:
                    self.makers.setdefault(patch["add"]["id"], who)
        if self.since is not None:
            ids = [p["add"]["id"] if "add" in p else p.get("set", p.get("remove")) for p in patches]
            if mine:
                self.since.mine(before, self.board, ids)
            else:
                self.since.theirs(before, self.board, who, ids)

    def catch_up(self, board: list[dict[str, Any]], applied: list[str]) -> None:
        """Takes the whole board, as the room gives it after a drop: what is different and was not sent by the agent, somebody
        else changed, and nobody can say who."""
        for change in applied:
            if change in self.sent:
                self.follow(self.sent.pop(change), True)
        if self.since is not None:
            self.since.theirs(self.board, board, None)
        self.board = board

    def others(self) -> list[str]:
        return [name for client, name in self.people.items() if client != self.client]

    def post(self, message: dict[str, Any]) -> None:
        body = json.dumps({"client": self.client, "version": VERSION, "messages": [message]}).encode("utf-8")
        request = urllib.request.Request(self.api + "/messages", body, {"Content-Type": "application/json"})
        try:
            OPENER.open(request, timeout=WAIT).close()
        except urllib.error.HTTPError as error:
            error.close()
            raise Refused("the room refused it: %s (%d)" % (error.reason, error.code)) from None
        except OSError as error:
            raise Refused("the room cannot be reached: %s" % getattr(error, "reason", error)) from None

    def send(self, patches: list[dict[str, Any]]) -> None:
        """Sends `patches` as one change and waits until the room has put it into its order."""
        change = str(uuid.uuid4())
        with self.changed:
            self.sent[change] = patches
        self.post({"type": "change", "id": change, "patches": patches})
        with self.changed:
            if not self.changed.wait_for(lambda: change in self.applied or self.over is not None, WAIT) or change not in self.applied:
                raise Refused("the change was sent, but the room did not confirm it; read the board before trying again")

    def upload(self, picture: Picture) -> None:
        """Puts `picture` into the room, as a browser does before the change that shows it (room-server spec, "Room pictures")."""
        if picture.name in self.uploaded:
            return
        request = urllib.request.Request("%s/pictures/%s" % (self.api, picture.hash), picture.data, {"Content-Type": picture.type}, method="PUT")
        try:
            OPENER.open(request, timeout=UPLOAD_WAIT).close()
        except urllib.error.HTTPError as error:
            error.close()
            # Whether the picture itself is too large was checked before.
            why = "the room has no space left for it; all its pictures together may have 100 MB" if error.code == 413 else "%s (%d)" % (error.reason, error.code)
            raise Refused("nothing was changed; %s was refused: %s" % (picture.file, why)) from None
        except OSError as error:
            raise Refused("nothing was changed; %s did not get to the room: %s" % (picture.file, getattr(error, "reason", error))) from None
        self.uploaded.add(picture.name)

    # --- the commands --------------------------------------------------------------------

    def answer(self, request: dict[str, Any], stopped: Callable[[], bool] = lambda: False) -> Any:
        """Does what `request` asks. `stopped` says whether the command that waits for the answer was interrupted."""
        if request.get("do") == "here":
            return True  # also while the connection is down: the stay goes on
        asking = {"look": self.look, "selection": self.selection}.get(request.get("do", ""))
        if asking is not None:
            # Beside the other commands: it can take seconds, and they need not wait for it.
            with self.changed:
                if not self.connected:
                    raise Refused("there is no connection to the room at the moment; try again")
            return asking(request)
        if request.get("do") == "point":
            return self.point(request, stopped)  # beside the others too: it takes seconds
        commands = {"read": self.read, "changes": self.changes, "change": self.change, "try": self.change, "undo": self.undo, "leave": self.leave}
        with self.command:
            command = commands.get(request.get("do", ""))
            if command is None:
                raise Refused("the `join` that runs does not know this command; leave and join again")
            with self.changed:
                self.changed.wait_for(lambda: self.connected or self.over is not None, WAIT)
                if not self.connected and command != self.leave:
                    raise Refused("there is no connection to the room at the moment; try again")
            return command(request)

    def read(self, request: dict[str, Any]) -> dict[str, Any]:
        wanted = request.get("type")
        with self.changed:
            board, people = self.board, self.others()
            if wanted is None:
                self.since = Since(board)
        return {"people": people, "about": about.shown(board), "objects": self.described(board, [o for o in in_order(board) if wanted in (None, o["type"])], request)}

    def changes(self, request: dict[str, Any]) -> dict[str, Any]:
        """What others changed since the last read, which this is from now on (room-agent spec, "Read what others changed")."""
        with self.changed:
            if self.since is None:
                raise Refused("there is no earlier read to compare with; read the whole board first, with `read`")
            board = self.board
            answer = told(self.since, board, lambda on, objects: self.described(on, objects, request), bool(request.get("relative")))
            self.since = Since(board)
            return {"people": self.others(), **answer}

    def changed_by_others(self) -> dict[str, int]:
        """How many objects others changed since the last read, for the answer of `change`; the description with the tags
        counts as one. Nothing when there are none."""
        with self.changed:
            found = self.since.all({o["id"]: o for o in self.board}) if self.since is not None else {}
        return {"others_changed": len(found)} if found else {}

    def described(self, board: list[dict[str, Any]], objects: list[dict[str, Any]], request: dict[str, Any]) -> list[dict[str, Any]]:
        """What the agent gets to see of `objects`, which are on `board`."""
        held = {o["id"]: o for o in board}
        names = {i: name for name, i in self.names.items()}
        relative = bool(request.get("relative"))
        held_by = holders(board) if relative else {}

        def seen(obj: dict[str, Any]) -> dict[str, Any]:
            name = {"goes_by": names[obj["id"]]} if obj["id"] in names else {}
            out = shown(obj, held, bool(request.get("full")))
            if relative:
                out = relative_to(out, frame_around(obj, held, held_by))
            size = estimate(obj)
            return {"id": obj["id"], **name, **out, **({"estimate": size} if size else {})}

        return [seen(o) for o in objects]

    def prepared(self, request: dict[str, Any], read_file: Callable[[str], Picture]) -> tuple[list[dict[str, Any]], Prepared]:
        """The board as it is now, and what the list of `request` does to it."""
        with self.changed:
            board = self.board
            view = list(self.views.values())[-1] if self.views else None
            held = {o["id"]: o for o in board}
            # Within the lock, as what others did since the last read goes on changing.
            whose = {i: not_the_agents(o, held, self.own, self.since, self.makers) for i, o in held.items()}
        return board, prepare(board, request.get("patches"), view, bool(request.get("free")), self.names, read_file, lambda obj: whose[obj["id"]])

    def change(self, request: dict[str, Any]) -> dict[str, Any]:
        read_file = functools.lru_cache(maxsize=None)(pictures.read)  # each file once, so that what goes up is what was checked
        board, prepared = self.prepared(request, read_file)
        if prepared.pictures and request["do"] == "change":
            for picture in prepared.pictures.values():
                self.upload(picture)
            board, prepared = self.prepared(request, read_file)  # it can take a while, and others went on drawing
        after = apply_patches(board, prepared.patches)
        steps = steps_of(board, after)
        made = {s.id for s in steps if s.before is None}
        added = {name: i for name, i in prepared.names.items() if i in made}
        images = {s.id: {"w": s.after["w"], "h": s.after["h"]} for s in steps if s.after is not None and s.id in prepared.pictures}
        sizes = {"images": {name: images[i] for name, i in added.items() if i in images}} if images else {}
        # Without those the tool made up for objects without a name, such as "#2".
        given = {p["add"].get("id") for p in request["patches"] if "add" in p}
        moved = {name: self.names[name] for name in added if name in self.names and name in given}
        together = {"removed_together": prepared.together} if prepared.together else {}
        if request["do"] == "try":
            tried = {**self.tried(steps, {**self.names, **added}), **sizes, **together}
            return tried if request.get("no_warnings") else {**tried, **warnings(after, steps, {i: name for name, i in {**self.names, **added}.items()})}
        if steps:
            self.send(prepared.patches)
            self.history.append((steps, moved, self.own))
            self.own = left_by_agent(self.own, steps)
            self.names.update({name: i for name, i in added.items() if name in given})
        answer = {
            "added": added,
            "changed": [s.id for s in steps if s.before is not None and s.after is not None],
            "removed": [s.id for s in steps if s.after is None and s.id not in prepared.counted],
            **together,
            **sizes,
        }
        if moved:
            answer["names_moved_from"] = moved
        answer.update(self.changed_by_others())
        if not request.get("no_warnings"):
            try:
                answer.update(warnings(after, steps, {i: name for name, i in self.names.items()}))
            except Exception as error:  # the change is made, so the answer must not say that it failed
                answer["warnings"] = ["the board could not be checked: %s: %s" % (type(error).__name__, error)]
        return answer

    @staticmethod
    def tried(steps: list[Any], names: dict[str, str]) -> dict[str, Any]:
        """How large the texts of a change would be, which is not made (room-agent spec, "Try a change"). What only
        goes along with its frame is as large as before."""
        by_id = {i: name for name, i in names.items()}
        sizes = {by_id.get(s.id, s.id): estimate(s.after) for s in steps if s.after is not None and not only_moved(s)}
        return {"changed_nothing": True, "estimates": {name: size for name, size in sizes.items() if size}}

    def look(self, request: dict[str, Any]) -> dict[str, Any]:
        """Saves a picture of the board that an open malzeit tab in the room draws (room-agent spec, "See
        a picture of the board")."""
        with self.changed:
            board = in_order(self.board)
        if not board:
            raise Refused("the board is empty, so there is no picture of it")
        what: dict[str, Any] = {}
        if request.get("frame") is not None:
            what["frame"] = frame_named(board, request["frame"], self.names)
        elif request.get("area") is not None:
            what["area"] = dict(zip("xywh", request["area"]))
        event = self.asked({"type": "look", **what}, "pictures of the board", NO_PICTURE["no-answer"])
        if "picture" not in event:
            raise Refused(NO_PICTURE.get(event.get("why", ""), "there is no picture"))
        data = base64.b64decode(event["picture"])
        width, height = (int.from_bytes(data[at : at + 4], "big") for at in (16, 20))
        area = event["area"]
        answer = {
            "file": self.save(data, request.get("file")),
            "width": width,
            "height": height,
            "area": {k: round(area[k], 1) for k in "xywh"},
            "pixels_per_unit": round(max(width, height) / max(area["w"], area["h"]), 4),
        }
        if event.get("missing"):
            answer["grey_boxes"] = event["missing"]
        return answer

    def selection(self, request: dict[str, Any]) -> dict[str, Any]:
        """The objects that the person of a screen name has selected, as their open page tells it (room-agent
        spec, "Know what a person has selected")."""
        with self.changed:
            people = {client: name for client, name in self.people.items() if client != self.client}
        client = person_named(people, str(request.get("name")))
        name = people[client]
        no_answer = NO_SELECTION["no-answer"] % name
        event = self.asked({"type": "selection", "of": client}, "what somebody has selected", no_answer)
        if "selected" not in event:
            raise Refused(NO_SELECTION["nobody"] % name if event.get("why") == "nobody" else no_answer)
        with self.changed:
            board = self.board
        selected = set(event["selected"])
        answer: dict[str, Any] = {"person": name, "objects": self.described(board, [o for o in in_order(board) if o["id"] in selected], request)}
        if not selected:
            answer["nothing_selected"] = True
        gone = sorted(selected - {o["id"] for o in answer["objects"]})
        if gone:
            answer["not_on_the_board"] = gone
        return answer

    def point(self, request: dict[str, Any], stopped: Callable[[], bool]) -> dict[str, Any]:
        """Shows the people objects, one after the other, or a place (room-agent spec, "Point at something")."""
        with self.changed:
            if not self.connected:
                raise Refused("there is no connection to the room at the moment; try again")
            if not self.others():
                raise Refused("nobody else is in the room, so nobody would see it")
            held = {o["id"]: o for o in in_order(self.board)}
        wanted: list[tuple[dict[str, Any], str | None]] = [({"object": name}, object_named(held, name, self.names)) for name in request["objects"]]
        if request.get("at"):
            wanted = [({"at": request["at"]}, None)]
        for what, object_id in wanted:
            if object_id is not None and target_of(held[object_id], held, []) is None:
                raise Refused("where %r is on the board cannot be told" % what["object"])
        if not self.pointing.acquire(blocking=False):
            raise Refused("you are pointing at something already; wait until that is over")
        # The trails of this command, for the message that takes them away.
        trails: list[int] = []
        whole = False
        try:
            shown_at: list[dict[str, Any]] = []
            origin = None
            for what, object_id in wanted:
                target = self.target(what, object_id)
                if target is None:
                    shown_at.append({**what, "no_longer_on_the_board": True})
                    continue
                leg = Leg(target, request["seconds"], origin)
                self.trails += 1
                shown_at.append({**what, "outside_the_view_of": self.show(leg, trails, stopped)})
                origin = target.way[-1]
            whole = True
        finally:
            self.take_away(trails, whole)
            self.pointing.release()
            if self.over is not None:  # a message that went after the agent had left was refused for that
                raise Refused(BROKEN_OFF) from None
        with self.changed:
            return {"pointed_at": shown_at, "view_not_known_of": [name for client, name in self.watching().items() if client not in self.views]}

    def watching(self) -> dict[str, str]:
        """The people who could see where the agent points, by client: other agents see nothing."""
        return {client: name for client, name in self.people.items() if client != self.client and not name.endswith(MARK)}

    def target(self, what: dict[str, Any], object_id: str | None) -> Target | None:
        """Where to point now, None when the object is gone meanwhile."""
        with self.changed:
            held = {o["id"]: o for o in self.board}
            views = list(self.views.values())
        if object_id is None:
            return target_at(*what["at"], views)
        return target_of(held[object_id], held, views) if object_id in held else None

    def show(self, leg: Leg, trails: list[int], stopped: Callable[[], bool]) -> list[str]:
        """Points at one target and gives who did not have it in view. The trail before it ends with the first message."""
        ended = [{"id": trail, "points": [], "ended": True} for trail in trails[-1:]]
        trails.append(self.trails)
        start = time.monotonic()
        before, last = 0.0, None
        while True:
            now = time.monotonic() - start
            if self.over is not None or stopped():
                raise Refused(BROKEN_OFF)
            if now >= leg.length:
                break
            pointer = dict(zip("xy", (round(v, 2) for v in leg.pointer(now))))
            points = leg.trail(before, now)
            if points or ended or pointer != last:
                self.post(presence(pointer, ended + ([{"id": trails[-1], "points": points}] if points else [])))
                ended = []
            before, last = now, pointer
            time.sleep(max(0.0, SEND_EVERY - (time.monotonic() - start - now)))
        with self.changed:
            return [name for client, name in self.watching().items() if client in self.views and not leg.target.seen_in(self.views[client])]

    def take_away(self, trails: list[int], whole: bool) -> None:
        """Takes the pointer away. The last trail fades when the pointing is over, and goes at once when it was broken off."""
        if whole:
            pieces = [{"id": trail, "points": [], "ended": True} for trail in trails[-1:]]
        else:
            pieces = [{"id": trail, "points": [], "dropped": True} for trail in trails[-2:]]  # the one before may still fade
        end = time.monotonic() + TAKE_AWAY
        while trails and self.over is None:  # who has left took the pointer along
            try:
                return self.post(presence(None, pieces))
            except Refused:
                if time.monotonic() > end:
                    return
                with self.changed:
                    self.changed.wait_for(lambda: self.over is not None, 0.5)

    def asked(self, question: dict[str, Any], topic: str, no_answer: str) -> dict[str, Any]:
        """Asks the room `question`, one at a time, and waits for what an open page answers. `topic` says
        what a server too old for it cannot give."""
        if not self.looking.acquire(blocking=False):
            raise Refused("the answer to another `look` or `selection` is on its way; wait for it")
        try:
            return self.answered(question, topic, no_answer)
        finally:
            self.looking.release()

    def answered(self, message: dict[str, Any], topic: str, no_answer: str) -> dict[str, Any]:
        question = str(uuid.uuid4())
        with self.changed:
            self.awaited, self.arrived = question, None
            drops = self.drops
        try:
            try:
                self.post({**message, "id": question})
            except Refused as refused:
                if "unknown message type" in str(refused):
                    raise Refused("the malzeit server of this room is too old to give %s" % topic) from None
                raise
            with self.changed:
                # After a drop nothing comes any more, also when the connection is back by now: the
                # server gives up on who is gone.
                self.changed.wait_for(lambda: self.arrived is not None or self.drops != drops or self.over is not None, LOOK_WAIT)
                if self.arrived is not None:
                    return self.arrived
                raise Refused(no_answer if self.drops == drops and self.over is None else "the connection to the room was lost before the answer came; try again")
        finally:
            with self.changed:
                self.awaited = self.arrived = None

    def save(self, data: bytes, file: str | None) -> str:
        try:
            if file is None:
                # mkdtemp makes a folder only this user can open.
                self.folder = self.folder or Path(tempfile.mkdtemp(prefix="malzeit-"))
                self.looks += 1
                file = str(self.folder / ("board-%d.png" % self.looks))
            Path(file).write_bytes(data)
        except OSError as error:
            raise Refused("the picture cannot be saved: %s" % error) from None
        return file

    def tidy(self) -> None:
        """Deletes the pictures that got no file of their own."""
        if self.folder is not None:
            shutil.rmtree(str(self.folder), ignore_errors=True)

    def undo(self, request: dict[str, Any]) -> dict[str, Any]:
        if not self.history:
            raise Refused("there is no change of yours to take back")
        with self.changed:
            board = self.board
        steps, moved, own = self.history[-1]
        patches, left = taking_back(board, steps, self.own)
        if patches:
            self.send(patches)
        self.history.pop()
        self.names.update(moved)
        self.own = left_after_undo(self.own, own, patches)
        return {"taken_back": len(patches), "left_as_it_is": left, "more_to_undo": len(self.history)}

    def leave(self, request: dict[str, Any]) -> dict[str, Any]:
        with contextlib.suppress(Refused):  # a room that is gone or out of reach is left as well
            self.post({"type": "leave"})
        self.end("")
        return {"left": True}


def presence(pointer: dict[str, float] | None, trails: list[dict[str, Any]]) -> dict[str, Any]:
    """The message by which the others see the agent's pointer. It has no view, so nobody who follows the agent is moved."""
    return {"type": "presence", "pointer": pointer, "view": None, "editing": None, "laser": trails}


def object_named(held: dict[str, dict[str, Any]], wanted: str, names: dict[str, str]) -> str:
    """The id of the object `wanted` stands for: its id, the name the agent gave it or the start of its id."""
    if wanted in held:
        return wanted
    found = [i for i in [named(wanted, names, held)] if i] or [i for i in held if wanted and i.startswith(wanted)]
    if len(found) != 1:
        raise Refused("%s has the name %r or an id that starts with it" % ("more than one object" if found else "no object", wanted))
    return found[0]


def frame_named(board: list[dict[str, Any]], wanted: str, names: dict[str, str]) -> str:
    """The id of the frame `wanted` stands for: its id, the name the agent gave it, its title or the
    start of its id."""
    frames = [o for o in board if o["type"] == "frame"]
    found = [o["id"] for o in frames if o["id"] == wanted] or [o["id"] for o in frames if o["id"] == names.get(wanted)]
    found = found or [o["id"] for o in frames if o["name"] == wanted or (wanted and wanted not in names and o["id"].startswith(wanted))]
    if not found:
        named(wanted, names, {o["id"]: o for o in board})  # says so when the agent's frame is gone
    if len(found) != 1:
        raise Refused("%s has the name %r or an id that starts with it" % ("more than one frame" if found else "no frame", wanted))
    return found[0]


def person_named(people: dict[str, str], wanted: str) -> str:
    """The client of the one person in `people`, names by client, who is called `wanted`: exactly, or else but for upper and
    lower case and spaces at the ends."""
    found = [c for c, name in people.items() if name == wanted]
    found = found or [c for c, name in people.items() if name.strip().casefold() == wanted.strip().casefold()]
    if not found:
        there = ", ".join(people.values())
        raise Refused("nobody in the room is called %r; %s" % (wanted, "there are: %s" % there if there else "you are alone in it"))
    if len(found) > 1:
        raise Refused(
            "%d people in the room are called %r, or one has it open in several tabs, so whose selection is meant is not known; ask your user "
            "to close the other tab or to join again under another name, or which object they mean" % (len(found), wanted)
        )
    return found[0]


def from_here(patches: Any) -> int:
    """Makes the paths of the picture files in the agent's list whole, as `join` may run in another folder. Gives how
    many there are."""
    found = 0
    for patch in patches if isinstance(patches, list) else []:
        obj = patch.get("add") if isinstance(patch, dict) else None
        if isinstance(obj, dict) and isinstance(obj.get("file"), str) and obj["file"]:
            obj["file"] = str(Path(obj["file"]).absolute())
            found += 1
    return found


# --- how the commands reach the one that joined ------------------------------------------------


def state_folder() -> Path:
    """The user's own folder for the file that says where the running `join` listens."""
    given = os.environ.get("MALZEIT_AGENT_DIR")
    if given:
        return Path(given)
    if os.name == "nt":
        return Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local") / "malzeit-agent"
    return Path(os.environ.get("XDG_CACHE_HOME") or Path.home() / ".cache") / "malzeit-agent"


def ask(request: dict[str, Any]) -> Any:
    """Sends a command to the running `join` and returns its answer."""
    nobody = Refused("not in a room; first run `join <room link>` in the background")
    try:
        state = json.loads((state_folder() / "room.json").read_text(encoding="utf-8"))
        line = socket.create_connection(("127.0.0.1", state["port"]), timeout=2 * WAIT + LOOK_WAIT + request.get("takes", 0))
    except (OSError, ValueError, KeyError, TypeError):
        raise nobody from None
    with line:
        try:
            line.sendall(json.dumps({**request, "key": state["key"]}).encode("utf-8") + b"\n")
            with line.makefile("rb") as reader:
                answer = json.loads(reader.readline().decode("utf-8"))
        except (OSError, ValueError):
            # Nothing, or no answer of ours: another program has the port of a `join` that crashed.
            raise nobody from None
    if "refused" in answer:
        raise Refused(answer["refused"])
    return answer["ok"]


class Desk:
    """Takes the commands for a session at a port of this machine (room-agent spec, "The commands
    are the user's alone")."""

    def __init__(self, session: Session):
        self.session = session
        self.key = secrets.token_hex(32)
        self.listener = socket.create_server(("127.0.0.1", 0))
        self.file = state_folder() / "room.json"

    def open(self) -> None:
        folder = self.file.parent
        folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        # mkstemp makes a file only this user can read; it then takes the place of an old one.
        handle, name = tempfile.mkstemp(dir=str(folder))
        with os.fdopen(handle, "w", encoding="utf-8") as file:
            json.dump({"port": self.listener.getsockname()[1], "key": self.key}, file)
        os.replace(name, str(self.file))
        threading.Thread(target=self.take_all, daemon=True).start()

    def close(self) -> None:
        self.listener.close()
        with contextlib.suppress(OSError, ValueError):
            if json.loads(self.file.read_text(encoding="utf-8"))["key"] == self.key:
                self.file.unlink()

    def take_all(self) -> None:
        while True:
            try:
                line, _ = self.listener.accept()
            except OSError:
                return
            threading.Thread(target=self.take, args=(line,), daemon=True).start()

    def take(self, line: socket.socket) -> None:
        with line, contextlib.suppress(OSError):
            line.settimeout(WAIT)
            with line.makefile("rb") as reader:
                text = reader.readline(MAX_COMMAND)
            try:
                request = json.loads(text.decode("utf-8"))
                known = hmac.compare_digest(str(request["key"]).encode("utf-8", "replace"), self.key.encode("utf-8"))
            except (ValueError, KeyError, TypeError):
                return
            if not known:
                return

            def stopped() -> bool:
                # The command sends nothing after its request, so what can be read is that it ended.
                return bool(select.select([line], [], [], 0)[0])

            try:
                answer = {"ok": self.session.answer(request, stopped)}
            except Refused as refused:
                answer = {"refused": str(refused)}
            except Exception as error:  # a fault in one command must not end the stay in the room
                answer = {"refused": "the tool failed: %s: %s" % (type(error).__name__, error)}
            line.sendall(json.dumps(answer).encode("utf-8") + b"\n")


def join(link: str, name: str) -> int:
    """Joins the room and stays until the agent leaves or the room is gone."""
    session = Session(link, name)
    try:
        ask({"do": "here"})
    except Refused:
        pass
    else:
        raise Refused("already in a room; `leave` it first")
    desk = Desk(session)
    desk.open()
    # A session that ends takes its `join` along; the others then see the agent leave at once.
    signal.signal(signal.SIGTERM, lambda *_: session.end("stopped"))
    threading.Thread(target=session.listen, daemon=True).start()
    try:
        with session.changed:
            while session.over is None:
                session.changed.wait(1.0)  # with a limit, or Windows takes no Ctrl+C
    except KeyboardInterrupt:
        session.end("stopped")
    finally:
        desk.close()
        if session.looking.locked() or session.pointing.locked():
            session.pointing.acquire(timeout=2)  # it notices with its next message
            time.sleep(0.2)  # the answer to `look`, `selection` or `point`, that nothing comes, is on its way
        session.tidy()
    if session.over == "":
        time.sleep(0.2)  # the answer to `leave` is on its way
        say("left the room")
        return 0
    if session.over == "stopped":
        with contextlib.suppress(Refused):
            session.post({"type": "leave"})
        return 130
    print("room.py: %s" % session.over, file=sys.stderr, flush=True)
    return 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="room.py", description="Take part in a malzeit room from the command line.")
    commands = parser.add_subparsers(dest="do", required=True, metavar="command")
    p = commands.add_parser("join", help="join a room and stay in it; run it in the background")
    p.add_argument("link", help="the room's link, as Share in malzeit shows it")
    p.add_argument("--name", default="Agent", help='the name the others see, with "(AI)" after it')
    p = commands.add_parser("read", help="the people in the room and the objects of the board, as JSON")
    p.add_argument("--type", choices=sorted(TYPES), help="only the objects of this type")
    p.add_argument("--full", action="store_true", help="with every point of the handwriting")
    p.add_argument("--relative", action="store_true", help="places count from the top left corner of the frame an object is in")
    p.add_argument("--changes", action="store_true", help="only what others changed since the last read of the whole board, and who")
    p = commands.add_parser("change", help="add, set and remove objects in one step")
    p.add_argument("file", help="a file with the JSON list of patches, or - for standard input")
    p.add_argument("--free", action="store_true", help="move the new objects together to a free place")
    p.add_argument("--no-warnings", action="store_true", help="do not list what probably looks wrong now")
    p.add_argument("--try", action="store_true", help="change nothing; say how large the texts would be and what would look wrong")
    p = commands.add_parser("look", help="save a picture of the board, which an open malzeit tab in the room draws")
    p.add_argument("file", nargs="?", help="where to save the PNG; without it, a file that goes when you leave")
    part = p.add_mutually_exclusive_group()
    part.add_argument("--frame", help="only this frame: its title, the name you gave it, or the start of its id")
    part.add_argument("--area", nargs=4, type=float, metavar=("X", "Y", "W", "H"), help="only this part of the board")
    p = commands.add_parser("selection", help="what a person in the room has selected, as JSON; their open malzeit tab tells it")
    p.add_argument("name", help="the person's screen name")
    p.add_argument("--full", action="store_true", help="with every point of the handwriting")
    p.add_argument("--relative", action="store_true", help="places count from the top left corner of the frame an object is in")
    p = commands.add_parser("point", help="show the people in the room an object or a place, with your pointer")
    p.add_argument("objects", nargs="*", metavar="object", help="its id, the name you gave it, or the start of its id; several are shown one after the other")
    p.add_argument("--at", nargs=2, type=float, metavar=("X", "Y"), help="this place on the board, in place of an object")
    p.add_argument("--seconds", type=float, default=SECONDS, help="how long the pointer stays at each, %g to %g; without it, %g" % (SHORTEST, LONGEST, SECONDS))
    commands.add_parser("undo", help="take back your last change")
    commands.add_parser("leave", help="leave the room")
    args = vars(parser.parse_args(argv))
    # Windows would read and write its own old encoding otherwise.
    for stream in (sys.stdin, sys.stdout, sys.stderr):
        with contextlib.suppress(AttributeError):
            stream.reconfigure(encoding="utf-8")
    try:
        if args["do"] == "join":
            return join(args["link"], args["name"])
        if args["do"] == "read" and args.pop("changes"):
            if args["type"] is not None:
                raise Refused("--changes tells about objects of every type, so it does not go with --type")
            args["do"] = "changes"  # a command of its own: a `join` from before it would answer with the whole board
        if args["do"] == "look":
            if args["file"] is not None:
                args["file"] = str(Path(args["file"]).absolute())
            area = args["area"]
            if area and not (all(map(math.isfinite, area)) and area[2] > 0 and area[3] > 0):
                raise Refused("an area is x, y, a width and a height above 0")
        if args["do"] == "point":
            if bool(args["objects"]) == bool(args["at"]):
                raise Refused("name one or more objects, or a place with --at X Y")
            if not all(map(math.isfinite, args["at"] or [])):
                raise Refused("a place is two numbers")
            if not SHORTEST <= args["seconds"] <= LONGEST:
                raise Refused("the pointer stays between %g and %g seconds" % (SHORTEST, LONGEST))
            args["takes"] = seconds_for(len(args["objects"]) or 1, args["seconds"])
            if args["takes"] > TOGETHER:
                raise Refused("one command points for at most %g seconds; point at fewer objects, or for fewer seconds" % TOGETHER)
        if args["do"] == "change":
            file = args.pop("file")
            # A command of its own, so that a `join` from before it refuses it and does not make the change.
            args["do"] = "try" if args.pop("try") else "change"
            try:
                args["patches"] = json.loads(sys.stdin.read() if file == "-" else Path(file).read_text(encoding="utf-8"))
            except OSError as error:
                raise Refused("%s cannot be read: %s" % (file, error.strerror)) from None
            except ValueError as error:
                raise Refused("the list is not JSON: %s" % error) from None
            args["takes"] = from_here(args["patches"]) * UPLOAD_WAIT
        print(json.dumps(ask(args), ensure_ascii=False, indent=1))
        return 0
    except Refused as refused:
        print("room.py: %s" % refused, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
