"""The cases in testdata/rooms/, which web/tests/shared-cases.test.ts runs against the browser's
rules as well (issue #41): changes applied to a board, and messages the server takes or refuses.
testdata/rooms/README.md says what the files hold."""

from __future__ import annotations

import functools
import json
import unittest
from pathlib import Path
from typing import Any, Dict, Iterator, List, Tuple

from malzeit_server.rooms import MAX_OBJECTS, MAX_PATCHES, MessageError, Room, Rooms, apply_patches, decode

CASES = Path(__file__).resolve().parents[2] / "testdata" / "rooms"
V = 3
"""The malzeit version the browsers of these tests send."""


def expand(value: Any) -> Any:
    """`value` with each generator in a list, {"repeat": n, "each": item, "from": start},
    replaced by n copies of item in which "{i}" in a string becomes start, start + 1, ..."""
    if isinstance(value, dict):
        return {k: expand(v) for k, v in value.items()}
    if not isinstance(value, list):
        return value
    out: List[Any] = []
    for item in value:
        if isinstance(item, dict) and set(item) - {"from"} == {"repeat", "each"}:
            start, text = item.get("from", 0), json.dumps(item["each"])
            out.extend(json.loads(text.replace("{i}", str(i))) for i in range(start, start + item["repeat"]))
        else:
            out.append(expand(item))
    return out


@functools.lru_cache(maxsize=None)
def _change_cases() -> Tuple[Tuple[str, str], ...]:
    return tuple(
        (path.name, json.dumps(expand(case)))
        for path in sorted((CASES / "changes").glob("*.json"))
        for case in json.loads(path.read_text(encoding="utf-8"))
    )


def change_cases() -> Iterator[Tuple[str, Dict[str, Any]]]:
    """Each case of testdata/rooms/changes/ with its file's name, expanded, as a new copy."""
    for name, text in _change_cases():
        yield name, json.loads(text)


class ChangeCasesTest(unittest.TestCase):
    def test_the_cases_are_there(self):
        names = [name for _, case in change_cases() for name in [case["name"]]]
        self.assertGreater(len(names), 30)
        self.assertEqual(len(names), len(set(names)), "each case has its own name")

    def test_apply_patches_ends_with_the_board_of_each_case(self):
        # The rules alone, as a browser applies them: a refused change never reaches a board.
        for file, case in change_cases():
            with self.subTest(file=file, case=case["name"]):
                objects = case["board"]
                for change in case["changes"]:
                    if "refused" not in change:
                        apply_patches(objects, change["patches"])
                self.assertEqual(objects, case["board_after"])

    def test_a_room_ends_with_the_board_of_each_case_and_refuses_what_it_says(self):
        for file, case in change_cases():
            with self.subTest(file=file, case=case["name"]):
                limits = case.get("limits", {})
                rooms = Rooms(grace=0.05, max_objects=limits.get("objects", MAX_OBJECTS), max_patches=limits.get("patches", MAX_PATCHES))
                room = rooms.create(case["board"], V)
                stream = room.join("anna", "Anna", V)
                try:
                    for n, change in enumerate(case["changes"]):
                        message = {"type": "change", "id": "c%d" % n, "patches": change["patches"]}
                        if "refused" in change:
                            with self.assertRaises(MessageError) as refused:
                                room.handle("anna", [message], V)
                            self.assertEqual(refused.exception.status, change["refused"])
                        else:
                            room.handle("anna", [message], V)
                    self.assertEqual(room.objects, case["board_after"])
                finally:
                    stream.end()


class MessageExamplesTest(unittest.TestCase):
    def test_the_server_takes_the_valid_messages_and_refuses_the_others_with_their_status(self):
        data = json.loads((CASES / "messages.json").read_text(encoding="utf-8"))
        board = expand(data["board"])
        for example in data["examples"]:
            with self.subTest(example=example["name"]):
                room = Rooms(grace=0.05).create(expand(data["board"]), V)
                stream = room.join("anna", "Anna", V)
                try:
                    if "refused" in example:
                        with self.assertRaises(MessageError) as refused:
                            send(room, example)
                        self.assertEqual(refused.exception.status, example["refused"])
                        self.assertEqual(room.objects, board)
                    else:
                        send(room, example)
                finally:
                    stream.end()


def send(room: Room, example: Dict[str, Any]) -> None:
    """Sends an example message to `room` from the person "anna", as the one message of a batch."""
    if "message" in example:
        room.handle("anna", [expand(example["message"])], V)
        return
    # The way the request reaches the server: one batch, read as a whole.
    body = '{"client":"anna","version":%d,"messages":[%s]}' % (V, example["text"])
    batch = decode(body.encode("utf-8"))
    room.handle(batch["client"], batch["messages"], batch["version"])

if __name__ == "__main__":
    unittest.main()
