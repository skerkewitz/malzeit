"""What others changed on the board since the agent last read it, and who (room-agent spec, "Read what others changed").

The board the agent knows is the one of its last whole `read` with its own changes since put into it. What differs from
that on the board now, somebody else did. Who it was comes from the changes the room sends (ADR-6JDYXCM0).
"""

from __future__ import annotations

from typing import Any, Callable, Iterable, NamedTuple

import about
from board import NOT_OBJECTS, PLACE, Object, changed_by_others, follows_others, holders, in_order, with_props, words_of

NEVER = object()
"""No value of a property, not even a missing one."""
NOT_KNOWN = 'The connection to the room was lost for a while. What has "by": null was changed meanwhile, and who did it is not known.'
Describe = Callable[["list[Object]", "list[Object]"], "list[Object]"]
"""Gives objects of a board as `read` prints them: first the board, then the objects."""


class Others(NamedTuple):
    """What others did to one object since the agent last read the board."""

    what: str
    """`added`, `changed` or `removed`."""
    by: dict[str | None, list[str]]
    """The properties each of them changed, none for an object added or removed, by screen name. The name is None where a
    lost connection hid who it was."""


class Since:
    """Follows the board from a `read` on. `of` tells what others did to one object, `all` to every one."""

    def __init__(self, board: list[Object]):
        self.known: dict[str, Object] = {about.ID: about.EMPTY, **{o["id"]: o for o in board}}
        """The objects as the agent knows them."""
        self.values: dict[str, dict[str, tuple[Any, str | None]]] = {}
        """What others set last of an object the agent knows: the value of each property, and who set it."""
        self.added: dict[str, str | None] = {}
        self.removed: dict[str, str | None] = {}
        self.dropped: set[str] = set()
        """What the agent removed itself. It stays in `known`, as an undo can bring it back."""

    def theirs(self, before: list[Object], after: list[Object], who: str | None, ids: Iterable[str] | None = None) -> None:
        """Takes a change by `who`, or by nobody knows whom: the board before and after it, and what it can have touched."""
        for i, old, new in _differing(before, after, ids):
            if new is None:
                self.removed[i] = who
                continue
            if old is None:
                self.removed.pop(i, None)
                if i in self.dropped or i not in self.known:
                    # For the agent it was not there, whatever it was before.
                    self.dropped.discard(i)
                    self.known.pop(i, None)
                    self.values.pop(i, None)
                    self.added.setdefault(i, who)
                    continue
                # Back again, as after an undo: what others had made of it before is still theirs.
                old = self.known[i]
                kept = self.values.get(i, {})
                new_values = {k: v for k, v in _set(old, new).items() if kept.get(k, (NEVER,))[0] != v}
            else:
                new_values = _set(old, new)
            if i in self.known:
                self.values.setdefault(i, {}).update({k: (v, who) for k, v in new_values.items()})

    def mine(self, before: list[Object], after: list[Object], ids: Iterable[str] | None = None) -> None:
        """Takes a change of the agent. A value that somebody else had set, and that the agent's undo puts back, is still theirs."""
        for i, old, new in _differing(before, after, ids):
            if new is None:
                self.dropped.add(i)
                continue
            self.dropped.discard(i)
            self.removed.pop(i, None)
            if i in self.known:
                theirs = self.values.get(i, {})
                changed = _set(self.known[i] if old is None else old, new)
                self.known[i] = with_props(self.known[i], {k: v for k, v in changed.items() if theirs.get(k, (NEVER,))[0] != v})
            elif i not in self.added:
                self.known[i] = new

    def of(self, object_id: str, held: dict[str, Object]) -> Others | None:
        """What others did to one object; `held` is the board now by id. None for nothing the agent does not know."""
        known, now = self.known.get(object_id), held.get(object_id)
        if object_id == about.ID:
            now = now or about.EMPTY
        if known is None:
            return Others("added", {self.added.get(object_id): []}) if now else None
        if now is None:
            return None if object_id in self.dropped else Others("removed", {self.removed.get(object_id): []})
        ignored = follows_others(known, now)
        values = self.values.get(object_id, {})
        by: dict[str | None, list[str]] = {}
        for key in _set(known, now):
            if key not in ignored:
                by.setdefault(values.get(key, (None, None))[1], []).append(key)
        return Others("changed", by) if by else None

    def all(self, held: dict[str, Object]) -> dict[str, Others]:
        """What others did to the board, by the ids of the objects."""
        out = {i: self.of(i, held) for i in {**self.values, **self.added, **self.removed}}
        return {i: others for i, others in out.items() if others}


def told(since: Since, board: list[Object], describe: Describe, relative: bool) -> dict[str, Any]:
    """What `read --changes` answers: what `describe` would now show differently because of others. A property counts as
    changed when it is shown differently, so with `relative` what a moved frame took along is left out."""
    held = {o["id"]: o for o in board}
    before = [o for i, o in since.known.items() if i not in since.dropped]
    knew = {o["id"]: o for o in before}
    found = since.all(held)
    inside: tuple[dict[str, str], dict[str, str]] = (holders(before), holders(board)) if relative else ({}, {})
    # Relative places also change when only the frame around them does.
    looked_at = {i for i, others in found.items() if others.what == "changed"}
    looked_at |= {i for held_by in inside for i, frame in held_by.items() if frame in found and i in knew and i in held}
    was = {o["id"]: o for o in describe(before, [knew[i] for i in looked_at if i != about.ID])}
    changed: list[Object] = []
    for now in describe(board, [o for o in in_order(board) if o["id"] in looked_at]):
        i = now["id"]
        frames = [found[held_by[i]] for held_by in inside if held_by.get(i) in found]
        skipped = {"goes_by", "estimate", "relative", *follows_others(knew[i], held[i])}
        props: dict[str | None, Object] = {}
        for key, value in _set(was[i], now).items():
            who = _who(now["type"], key, found.get(i), frames)
            if key not in skipped and who is not NEVER:
                props.setdefault(who, {})[key] = value
        for who, values in props.items():
            counted = {"relative": True} if now.get("relative") and PLACE & values.keys() else {}
            changed.append({**_called(now), "by": who, **counted, "props": values})

    answer: dict[str, Any] = {}
    if about.ID in found:
        answer["about"] = [_about(who, keys, knew[about.ID], held.get(about.ID, about.EMPTY)) for who, keys in found[about.ID].by.items()]
    added = describe(board, [o for o in in_order(board) if o["id"] in found and found[o["id"]].what == "added"])
    answer["added"] = [{"id": o["id"], "by": _one(found[o["id"]]), **o} for o in added]
    answer["changed"] = changed
    gone = describe(before, [o for o in in_order(before) if o["id"] in found and found[o["id"]].what == "removed"])
    answer["removed"] = [{**_called(o), "by": _one(found[o["id"]])} for o in gone]
    if any(entry["by"] is None for entries in answer.values() for entry in entries):
        answer["not_known_who"] = NOT_KNOWN
    return answer


def _one(others: Others) -> str | None:
    return next(iter(others.by))


def _called(obj: Object) -> Object:
    """What tells a reader which object is meant."""
    words = words_of(obj)
    return {**{k: obj[k] for k in ("id", "goes_by", "type") if k in obj}, **dict([words] if words else [])}


def not_the_agents(obj: Object, held: dict[str, Object], own: dict[str, Object], since: Since | None, makers: dict[str, str | None]) -> str | None:
    """Why `obj` is not the agent's alone, None when it is: somebody else added it, or changed it by the rule of undo (`changed_by_others`)
    and the agent has not read that yet. `own` has the objects the agent added, `makers` who added others, as far as that is known."""
    others = since.of(obj["id"], held) if since is not None else None
    changed = {k: who for who, keys in others.by.items() for k in keys if k != "order"} if others else {}
    if obj["id"] not in own:
        maker = makers.get(obj["id"])
        text = "%s added it" % maker if maker else "you did not add it"
        by = dict.fromkeys(changed.values())
        return text + (", and %s changed it since you read it" % " and ".join(who or "somebody" for who in by) if by else "")
    theirs = [k for k in changed_by_others(own[obj["id"]], obj) if since is None or k in changed]
    if not theirs:
        return None
    by = dict.fromkeys(changed.get(k) or "somebody" for k in theirs)
    return "%s changed its %s" % (" and ".join(by), ", ".join(theirs))


def _who(kind: str, key: str, others: Others | None, frames: list[Others]) -> Any:
    """Who made `key` of an object different as it is shown, NEVER for nobody: whoever set it or what it is worked out from,
    or else moved, added or removed the frame it counts from."""
    authors = {k: who for who, keys in others.by.items() for k in keys} if others else {}
    sources = [key]
    if kind == "stroke" and key in ("x", "y", "w", "h"):
        sources.append("points")
    if key in PLACE:
        sources += [{"x1": "start", "y1": "start", "x2": "end", "y2": "end"}.get(key, key), "frame"]
    for source in sources:
        if source in authors:
            return authors[source]
    if key in PLACE:
        for frame in frames:
            for who, keys in frame.by.items():
                if frame.what != "changed" or {"x", "y"} & set(keys):
                    return who
    return NEVER


def _about(who: str | None, keys: list[str], was: Object, now: Object) -> dict[str, Any]:
    """What one person changed of the board's description and tags, in the words `change` takes."""
    out: dict[str, Any] = {"by": who}
    if "description" in keys:
        out["description"] = now.get("description")
    tags = sorted(k for k in keys if k.startswith(about.KEY))
    lists = {"add_tags": [now[k] for k in tags if k in now], "remove_tags": [was[k] for k in tags if k not in now]}
    return {**out, **{name: found for name, found in lists.items() if found}}


def _set(old: Object, new: Object) -> dict[str, Any]:
    """The properties that are different in `new`, None for one that is gone."""
    return {k: new.get(k) for k in {**old, **new} if old.get(k) != new.get(k)}


def _differing(before: list[Object], after: list[Object], ids: Iterable[str] | None) -> list[tuple[str, Object | None, Object | None]]:
    """The objects that differ between two boards, of `ids` or of all, and the description: the id, and the object in both.
    The board's grid and palette are left out, as `read` does not print them."""
    old, new = {o["id"]: o for o in before}, {o["id"]: o for o in after}
    out: list[tuple[str, Object | None, Object | None]] = []
    for i in dict.fromkeys([*old, *new] if ids is None else ids):
        was, now = old.get(i), new.get(i)
        if i == about.ID:
            # The entry of the description is as good as always there, as in `steps_of`.
            was, now = was or about.EMPTY, now or about.EMPTY
        elif (was or now or {}).get("type") in NOT_OBJECTS:
            continue
        if was is not now and was != now:
            out.append((i, was, now))
    return out
