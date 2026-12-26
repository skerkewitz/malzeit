"""The description and the tags of a board (board-description spec), as in web/src/engine/about.ts.

They are an entry of the board's list, `{"id": "about", "type": "about", "description": "...", "tag:api": "API"}`:
each tag is a property of its own, so that two who add tags at the same time both keep theirs.
"""

from __future__ import annotations

from typing import Any

from objects import LIMITS, length

ID = "about"
EMPTY = {"id": ID, "type": ID}
KEY = "tag:"


def key_of(tag: str) -> str:
    """The property that holds `tag`: upper and lower case make no other one."""
    return KEY + tag.lower()


def of(board: list[dict[str, Any]]) -> dict[str, Any]:
    """The entry of `board`, an empty one where it has none that malzeit takes."""
    return next((o for o in board if o["id"] == ID and is_taken(o)), EMPTY)


def shown(board: list[dict[str, Any]]) -> dict[str, Any]:
    """The description, "" for none, and the tags as the agent reads them."""
    entry = of(board)
    return {"description": entry.get("description", ""), "tags": [entry[key] for key in sorted(entry) if key.startswith(KEY)]}


def is_taken(entry: dict[str, Any]) -> bool:
    """Whether malzeit takes `entry` from outside. More tags than a board can be given are taken: several people can add some at once."""
    if not isinstance(entry.get("description", ""), str) or length(entry.get("description", "")) > LIMITS["board-description"]:
        return False
    return all(isinstance(tag, str) and _is_tag(tag) and key_of(tag) == key for key, tag in entry.items() if key.startswith(KEY))


def _is_tag(tag: str) -> bool:
    return tag != "" and tag.strip() == tag and length(tag) <= LIMITS["tag"]


def changes(entry: dict[str, Any], asked: Any) -> tuple[dict[str, Any], list[str]]:
    """The properties to set for what the agent asks for, null for one to take away, and what is wrong with it."""
    if not isinstance(asked, dict) or not asked or not set(asked) <= {"description", "add_tags", "remove_tags"}:
        return {}, ['"about" takes a description, add_tags and remove_tags, at least one of them']
    props: dict[str, Any] = {}
    wrong: list[str] = []
    if "description" in asked:
        text = asked["description"]
        if text is not None and (not isinstance(text, str) or length(text.strip()) > LIMITS["board-description"]):
            wrong.append("description has to be text of at most %d characters, or null" % LIMITS["board-description"])
        else:
            props["description"] = (text or "").strip() or None
    lists = {}
    for name in ("remove_tags", "add_tags"):
        tags = asked.get(name, [])
        if not isinstance(tags, list) or not all(isinstance(tag, str) and _is_tag(tag.strip()) for tag in tags):
            wrong.append("%s has to be a list of tags, each a text of 1 to %d characters" % (name, LIMITS["tag"]))
            tags = []
        lists[name] = [tag.strip() for tag in tags]
    if wrong:
        return {}, wrong
    props.update({key_of(tag): None for tag in lists["remove_tags"]})
    there = {key for key in entry if key.startswith(KEY)} - props.keys()
    for tag in lists["add_tags"]:
        # The first spelling stays.
        if key_of(tag) not in there:
            there.add(key_of(tag))
            props[key_of(tag)] = tag
    if len(there) > LIMITS["tags"] and any(props.get(key_of(tag)) for tag in lists["add_tags"]):
        return {}, ["a board has at most %d tags; these would be %d" % (LIMITS["tags"], len(there))]
    return {key: value for key, value in props.items() if entry.get(key) != value}, []
