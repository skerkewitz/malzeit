"""The tool in a room of the real server, run as an agent runs it: each command a process of its
own (room-agent spec)."""

from __future__ import annotations

import contextlib
import io
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from typing import Any
from unittest import mock

from tests import TOOL

from malzeit_server.rooms import Rooms
from malzeit_server.server import AppServer

from board import Refused
from objects import VERSION, encode_points
from room import Session, main, screen_name

NOTE = {"id": "note-1", "type": "note", "x": 0, "y": 0, "w": 200, "h": 200, "text": "Lunch", "color": "#ffec99"}
STROKE = {"id": "ink-1", "type": "stroke", "points": encode_points([10, 40, 30, 20]), "color": "#1e1e1e", "width": 3}


class RoomCase(unittest.TestCase):
    """A server with one room, in which "Stefan" is, and a folder of the test's own for the tool."""

    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.folder = Path(temporary.name)
        self.server = AppServer(("127.0.0.1", 0), str(self.folder), quiet=True, rooms=Rooms(grace=5.0))
        threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.room = self.server.rooms.create([dict(NOTE), dict(STROKE)], VERSION)
        stream = self.room.join("stefan", "Stefan", VERSION)
        self.addCleanup(stream.end)
        self.address = "http://127.0.0.1:%d" % self.server.server_address[1]
        self.link = "%s/r/%s" % (self.address, self.room.id)
        self.env = {**os.environ, "MALZEIT_AGENT_DIR": str(self.folder / "state"), "PYTHONDONTWRITEBYTECODE": "1"}
        self.tool = TOOL / "room.py"

    def start(self, link: str | None = None, name: str = "Claude") -> subprocess.Popen[str]:
        """Starts `join` in the background."""
        joined = subprocess.Popen(
            [sys.executable, str(self.tool), "join", link or self.link, "--name", name],
            env=self.env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8",
        )

        def stop() -> None:
            joined.kill()
            joined.communicate()

        self.addCleanup(stop)
        return joined

    def join(self) -> subprocess.Popen[str]:
        joined = self.start()
        self.assertIn("in the room as Claude (AI), with Stefan; 2 objects", joined.stdout.readline())
        return joined

    def run_tool(self, *arguments: str, stdin: Any = None) -> subprocess.CompletedProcess[str]:
        text = None if stdin is None else json.dumps(stdin)
        return subprocess.run([sys.executable, str(self.tool), *arguments], env=self.env, input=text, capture_output=True, text=True, encoding="utf-8", timeout=30)

    def ok(self, *arguments: str, stdin: Any = None) -> Any:
        ran = self.run_tool(*arguments, stdin=stdin)
        self.assertEqual((ran.returncode, ran.stderr), (0, ""))
        return json.loads(ran.stdout)

    def refused(self, *arguments: str, stdin: Any = None) -> str:
        ran = self.run_tool(*arguments, stdin=stdin)
        self.assertEqual((ran.returncode, ran.stdout), (1, ""))
        return ran.stderr

    def names(self) -> list[str]:
        with self.room.lock:
            return [p.name for p in self.room.people.values()]

    def stefan(self, *patches: dict[str, Any]) -> None:
        self.room.handle("stefan", [{"type": "change", "id": os.urandom(8).hex(), "patches": list(patches)}], VERSION)

    def until(self, true: Any) -> None:
        end = time.monotonic() + 10
        while not true():
            self.assertLess(time.monotonic(), end, "it did not happen within 10 seconds")
            time.sleep(0.02)

    def cut(self) -> None:
        """Ends the agent's event stream, as a lost connection does."""
        with self.room.lock:
            streams = [s for p in self.room.people.values() if p.name != "Stefan" for s in p.streams]
        self.assertTrue(streams)
        for stream in streams:
            stream.end()


class StayTest(RoomCase):
    def test_claude_joins_and_leaves(self):
        joined = self.join()
        self.ok("read")
        self.assertEqual(self.names(), ["Stefan", "Claude (AI)"])
        self.ok("change", "-", stdin=[{"add": {"type": "text", "x": 0, "y": 300, "text": "Hello"}}])
        self.ok("leave")
        self.assertEqual(self.names(), ["Stefan"])
        self.assertEqual(len(self.room.objects), 3)
        self.assertEqual(joined.wait(10), 0)
        self.assertFalse((self.folder / "state" / "room.json").exists())

    def test_a_command_without_a_room(self):
        self.assertIn("not in a room; first run", self.refused("read"))

    def test_already_in_a_room(self):
        self.join()
        other = self.server.rooms.create([], VERSION)
        self.assertIn("already in a room", self.refused("join", "%s/r/%s" % (self.address, other.id)))
        self.assertEqual(self.ok("read")["people"], ["Stefan"])

    def test_a_short_drop(self):
        joined = self.join()
        self.ok("change", "-", stdin=[{"set": "note", "props": {"color": "pink"}}])
        self.cut()
        self.assertIn("connection lost", joined.stdout.readline())
        self.stefan({"set": "note-1", "props": {"text": "Dinner"}})
        self.assertIn("in the room", joined.stdout.readline())
        self.assertEqual(self.ok("read", "--type", "note")["objects"][0]["text"], "Dinner")
        self.ok("undo")
        self.assertEqual(self.room.objects[0], {**NOTE, "text": "Dinner"})
        self.assertEqual(self.names(), ["Stefan", "Claude (AI)"])

    def test_the_server_was_restarted(self):
        joined = self.join()
        self.server.rooms = Rooms()
        self.cut()
        _, errors = joined.communicate(timeout=20)
        self.assertEqual(joined.returncode, 1)
        self.assertIn("the room no longer exists", errors)
        self.assertIn("not in a room", self.refused("read"))

    def test_a_newer_room(self):
        newer = self.server.rooms.create([], VERSION + 1)
        self.assertIn("newer malzeit", self.refused("join", "%s/r/%s" % (self.address, newer.id)))

    def test_somebody_with_a_newer_malzeit_joins(self):
        joined = self.join()
        self.room.join("anna", "Anna", VERSION + 1)
        _, errors = joined.communicate(timeout=20)
        self.assertIn("newer malzeit", errors)

    def test_links_that_lead_nowhere(self):
        self.assertIn("no room link", self.refused("join", "https://is.gd/abc"))
        self.assertIn("no room at this link", self.refused("join", "%s/r/%s" % (self.address, "0" * 8 + "-0000-0000-0000-" + "0" * 12)))
        with socket.socket() as free:
            free.bind(("127.0.0.1", 0))
            self.assertIn("cannot be reached", self.refused("join", "http://127.0.0.1:%d/r/%s" % (free.getsockname()[1], self.room.id)))

    def test_joined_as_claude(self):
        for given, seen in [("Claude", "Claude (AI)"), ("Claude (AI)", "Claude (AI)"), ("  ", "Agent (AI)"), ("x" * 60, "x" * 35 + " (AI)")]:
            self.assertEqual(screen_name(given), seen)

    def test_the_folder_works_copied_somewhere_else(self):
        copy = self.folder / "skills with space" / "malzeit-room"
        shutil.copytree(TOOL, copy, ignore=shutil.ignore_patterns("__pycache__"))
        self.tool = copy / "room.py"
        self.join()
        self.assertEqual(len(self.ok("read")["objects"]), 2)


class CommandTest(RoomCase):
    def test_read_after_a_change_by_somebody_else(self):
        self.join()
        self.stefan({"add": {**NOTE, "id": "note-2", "text": "Grüße 🍕"}})
        self.assertEqual(self.ok("read", "--type", "note")["objects"], [NOTE, {**NOTE, "id": "note-2", "text": "Grüße 🍕"}])

    def test_handwriting_on_the_board(self):
        self.join()
        ink = self.ok("read", "--type", "stroke")["objects"][0]
        self.assertEqual([ink[k] for k in ("points", "x", "y", "w", "h")], [2, 10, 20, 20, 20])
        self.assertEqual(self.ok("read", "--type", "stroke", "--full")["objects"][0]["points"], [10, 40, 30, 20])

    def test_a_change_from_a_file_is_one_change_and_one_undo(self):
        self.join()
        before = self.room.objects
        seq = self.room.seq
        shape = {"type": "shape", "shape": "rect", "y": 0, "w": 90, "h": 60}
        file = self.folder / "draw.json"
        file.write_text(json.dumps([
            {"add": {**shape, "id": "a", "x": 0, "text": "Ä"}}, {"add": {**shape, "id": "b", "x": 300}},
            {"add": {"type": "connector", "start": "a", "end": "b"}}, {"set": "note-1", "props": {"markdown": True}},
        ]), encoding="utf-8")
        result = self.ok("change", str(file), "--free")
        self.assertEqual((sorted(result["added"]), result["changed"], result["removed"]), (["#2", "a", "b"], ["note-1"], []))
        self.assertEqual((self.room.seq, len(self.room.objects)), (seq + 1, 5))
        self.assertEqual(self.ok("undo"), {"taken_back": 4, "left_as_it_is": [], "more_to_undo": 0})
        self.assertEqual(self.room.objects, before)
        self.assertIn("no change of yours", self.refused("undo"))

    def test_what_the_board_is_about(self):
        self.join()
        self.assertEqual(self.ok("read")["about"], {"description": "", "tags": []})
        self.stefan({"add": {"id": "about", "type": "about", "description": "Login", "tag:api": "API"}})
        read = self.ok("read")
        self.assertEqual((read["about"], len(read["objects"])), ({"description": "Login", "tags": ["API"]}, 2))
        self.assertIn("1 to 30 characters", self.refused("change", "-", stdin=[{"about": {"add_tags": ["x" * 31]}}]))
        change = [{"about": {"description": "How login works", "add_tags": ["login"]}}]
        self.assertEqual(self.ok("change", "-", "--try", stdin=change)["estimates"], {})
        self.assertEqual(self.ok("change", "-", stdin=change), {"added": {}, "changed": ["about"], "removed": [], "warnings": []})
        self.assertIn({"id": "about", "type": "about", "description": "How login works", "tag:api": "API", "tag:login": "login"}, self.room.objects)
        self.stefan({"set": "about", "props": {"tag:retro": "Retro"}})
        self.ok("undo")
        self.until(lambda: self.ok("read")["about"] == {"description": "Login", "tags": ["API", "Retro"]})

    def test_a_name_in_a_later_change(self):
        joined = self.join()
        legend = {"add": {"id": "legend", "type": "text", "x": 0, "y": 300, "text": "Legend"}}
        unnamed = {"add": {"type": "text", "x": 0, "y": 400, "text": "None"}}
        first = self.ok("change", "-", stdin=[legend, unnamed])
        self.assertNotIn("names_moved_from", first)
        self.cut()
        self.assertIn("connection lost", joined.stdout.readline())
        self.assertIn("in the room", joined.stdout.readline())
        self.assertEqual(self.ok("change", "-", stdin=[{"set": "legend", "props": {"x": 40}}])["changed"], [first["added"]["legend"]])
        texts = self.ok("read", "--type", "text")["objects"]
        self.assertEqual([(o["id"], o.get("goes_by"), o["x"]) for o in texts], [(first["added"]["legend"], "legend", 40), (first["added"]["#1"], None, 0)])
        self.assertIn("no object", self.refused("change", "-", stdin=[{"remove": "#1"}]))
        self.assertNotIn("legend", json.dumps(self.room.objects))
        self.stefan({"remove": first["added"]["legend"]})
        self.assertIn("no longer on the board", self.refused("change", "-", stdin=[{"remove": "legend"}]))

    def test_a_frame_moves_with_what_it_holds_as_one_step(self):
        self.join()
        lane = {"id": "lane", "type": "frame", "x": 1000, "y": 500, "w": 400, "h": 300, "name": "Lane"}
        inside = {"id": "in", "type": "note", "x": 10, "y": 20, "text": "Tea", "frame": "lane"}
        ids = self.ok("change", "-", stdin=[{"add": lane}, {"add": inside, "relative": True}])["added"]
        drawn = self.room.objects
        seq = self.room.seq
        self.assertEqual(sorted(self.ok("change", "-", stdin=[{"set": "lane", "props": {"x": 0}}])["changed"]), sorted(ids.values()))
        self.assertEqual(self.room.seq, seq + 1)
        notes = [[o["x"], o["y"], o.get("relative")] for o in self.ok("read", "--type", "note")["objects"]]
        self.assertEqual(notes, [[0, 0, None], [10, 520, None]])
        notes = [[o["x"], o["y"], o.get("relative")] for o in self.ok("read", "--type", "note", "--relative")["objects"]]
        self.assertEqual(notes, [[0, 0, None], [10, 20, True]])
        self.assertEqual(self.ok("undo")["left_as_it_is"], [])
        self.assertEqual(self.room.objects, drawn)

    def test_undo_keeps_the_note_that_stefan_wrote_in(self):
        joined = self.join()
        ids = self.ok("change", "-", stdin=[{"add": {"id": name, "type": "note", "x": 300, "y": 0, "text": "Agent"}} for name in "ab"])["added"]
        self.ok("change", "-", stdin=[{"set": "a", "props": {"color": "pink"}}, {"set": "b", "props": {"color": "pink"}}])
        # What happens while the connection is down counts as well.
        self.cut()
        self.stefan({"set": ids["a"], "props": {"text": "Stefan's words"}})
        self.assertIn("connection lost", joined.stdout.readline())
        self.assertIn("in the room", joined.stdout.readline())
        self.assertEqual(self.ok("undo")["left_as_it_is"], [])
        self.assertEqual(self.ok("undo"), {"taken_back": 1, "left_as_it_is": ["%s: kept, as somebody else changed its text" % ids["a"]], "more_to_undo": 0})
        self.assertEqual([o.get("text") for o in self.room.objects], ["Lunch", None, "Stefan's words"])

    def test_the_same_drawing_again_after_undo(self):
        self.join()
        drawing = [{"add": {"id": "legend", "type": "text", "x": 0, "y": 300, "text": "Legend"}}]
        first = self.ok("change", "-", stdin=drawing)["added"]["legend"]
        self.ok("undo")
        self.assertIn("no longer on the board", self.refused("change", "-", stdin=[{"remove": "legend"}]))
        again = self.ok("change", "-", stdin=drawing)
        second = again["added"]["legend"]
        self.assertEqual(again["names_moved_from"], {"legend": first})
        self.assertEqual(self.ok("change", "-", stdin=[{"set": "legend", "props": {"x": 5}}])["changed"], [second])

    def test_undo_gives_a_name_back(self):
        self.join()
        drawing = [{"add": {"id": "legend", "type": "text", "x": 0, "y": 300, "text": "Legend"}}]
        first = self.ok("change", "-", stdin=drawing)["added"]["legend"]
        self.assertEqual(self.ok("change", "-", stdin=drawing)["names_moved_from"], {"legend": first})
        self.ok("undo")
        self.assertEqual(self.ok("change", "-", stdin=[{"remove": "legend"}])["removed"], [first])

    def test_a_refused_list_changes_nothing(self):
        self.join()
        before = self.room.objects
        self.assertIn("nothing was changed", self.refused("change", "-", stdin=[{"set": "note-1", "props": {"x": 5}}, {"remove": "nobody"}]))
        self.assertIn("not JSON", self.run_tool("change", str(self.tool)).stderr)
        self.assertIn("cannot be read", self.refused("change", str(self.folder / "missing.json")))
        self.assertEqual(self.room.objects, before)

    def test_what_the_room_refuses_is_told(self):
        self.room.max_objects = 2
        self.join()
        self.assertIn("more than 2 objects", self.refused("change", "-", stdin=[{"add": {"type": "text", "x": 0, "y": 0, "text": "a"}}]))
        self.assertIn("no change of yours", self.refused("undo"))

    def test_a_change_larger_than_the_request_of_older_servers(self):
        # A room takes a change as large as a board; the command that carries it has to fit as well.
        self.join()
        note = {"type": "note", "x": 0, "y": 0, "text": "x" * 3_000_000}
        made = self.ok("change", "-", "--no-warnings", stdin=[{"add": {**note, "x": 300 * i}} for i in range(3)])
        self.assertEqual(len(made["added"]), 3)


class ChangesTest(RoomCase):
    """`read --changes` (room-agent spec, "Read what others changed")."""

    def read_changes(self, *how: str) -> dict[str, Any]:
        return self.ok("read", "--changes", *how)

    def back_after_a_cut(self, joined: subprocess.Popen[str], meanwhile: Any) -> None:
        self.cut()
        meanwhile()
        self.assertIn("connection lost", joined.stdout.readline())
        self.assertIn("in the room", joined.stdout.readline())

    def test_what_stefan_did_and_then_nothing(self):
        self.join()
        self.ok("read")
        added = {**NOTE, "id": "note-2", "text": "Dinner", "x": 300}
        self.stefan({"add": added}, {"set": "note-1", "props": {"color": "#a5d8ff", "y": 50}}, {"remove": "ink-1"})
        nothing = {"people": ["Stefan"], "added": [], "changed": [], "removed": []}
        self.assertEqual(self.read_changes(), {
            "people": ["Stefan"],
            "added": [{**added, "by": "Stefan"}],
            "changed": [{"id": "note-1", "type": "note", "text": "Lunch", "by": "Stefan", "props": {"color": "#a5d8ff", "y": 50}}],
            "removed": [{"id": "ink-1", "type": "stroke", "by": "Stefan"}],
        })
        self.assertEqual(self.read_changes(), nothing)
        self.stefan({"set": "note-1", "props": {"y": 0}})
        self.ok("read")
        self.assertEqual(self.read_changes(), nothing)

    def test_only_a_read_of_the_whole_board_counts(self):
        self.join()
        for how in ((), ("--full",), ("--relative",)):
            self.assertIn("read the whole board first", self.refused("read", "--changes", *how))
        self.ok("read", "--type", "note")
        self.assertIn("read the whole board first", self.refused("read", "--changes"))
        self.ok("read")
        self.stefan({"set": "note-1", "props": {"text": "Dinner"}})
        self.ok("read", "--type", "note")
        self.assertIn("does not go with --type", self.refused("read", "--changes", "--type", "note"))
        self.assertEqual(self.read_changes()["changed"][0]["props"], {"text": "Dinner"})

    def test_what_the_agent_did_is_left_out(self):
        self.join()
        self.ok("read")
        ids = self.ok("change", "-", stdin=[{"add": {"id": "a", "type": "note", "x": 300, "y": 0, "text": "Tea"}}, {"set": "note-1", "props": {"x": 20}}])["added"]
        self.assertEqual(self.read_changes()["added"], [])
        self.ok("change", "-", stdin=[{"set": "a", "props": {"x": 400}}])
        self.stefan({"set": ids["a"], "props": {"text": "Coffee"}})
        self.ok("undo")
        self.assertEqual(self.read_changes()["changed"], [{"id": ids["a"], "goes_by": "a", "type": "note", "text": "Coffee", "by": "Stefan", "props": {"text": "Coffee"}}])

    def test_change_says_how_many_others_changed(self):
        self.join()
        step = [{"set": "note-1", "props": {"x": 20}}]
        self.stefan({"set": "note-1", "props": {"text": "Dinner"}})
        self.assertNotIn("others_changed", self.ok("change", "-", stdin=step))
        self.ok("read")
        self.assertNotIn("others_changed", self.ok("change", "-", stdin=step))
        self.stefan({"set": "note-1", "props": {"text": "Tea", "y": 5}}, {"remove": "ink-1"}, {"add": {"id": "about", "type": "about", "description": "Login"}})
        self.assertEqual(self.ok("change", "-", stdin=step)["others_changed"], 3)
        self.assertEqual(self.read_changes()["about"], [{"by": "Stefan", "description": "Login"}])
        self.assertNotIn("others_changed", self.ok("change", "-", stdin=step))

    def test_after_a_lost_connection(self):
        joined = self.join()
        self.ok("read")
        self.stefan({"set": "note-1", "props": {"x": 5}})
        self.until(lambda: "others_changed" in self.ok("change", "-", stdin=[{"set": "ink-1", "props": {"color": "red"}}]))
        self.back_after_a_cut(joined, lambda: self.stefan({"set": "note-1", "props": {"text": "Dinner"}}))
        told = self.read_changes()
        self.assertEqual([(c["by"], c["props"]) for c in told["changed"]], [("Stefan", {"x": 5}), (None, {"text": "Dinner"})])
        self.assertIn("who did it is not known", told["not_known_who"])
        self.back_after_a_cut(joined, lambda: None)
        self.assertNotIn("not_known_who", self.read_changes())

    def test_a_person_who_left_is_still_named(self):
        self.join()
        stream = self.room.join("anna", "Anna", VERSION)
        self.ok("read")
        self.room.handle("anna", [{"type": "change", "id": "c1", "patches": [{"set": "note-1", "props": {"x": 5}}]}, {"type": "leave"}], VERSION)
        stream.end()
        self.until(lambda: self.ok("read", "--type", "note")["people"] == ["Stefan"])
        self.assertEqual(self.read_changes()["changed"][0]["by"], "Anna")


class DropTest(unittest.TestCase):
    """What a drop hides, without a room."""

    def test_a_change_of_the_agent_that_arrived_while_it_was_away(self):
        session = Session("http://localhost/r/" + "0" * 8 + "-0000-0000-0000-" + "0" * 12, "Claude")
        welcome = {"type": "welcome", "people": [], "applied": [], "objects": [dict(NOTE), dict(STROKE)]}
        with contextlib.redirect_stdout(io.StringIO()):
            session.take(welcome)
            session.read({})
            session.sent["c1"] = [{"set": "note-1", "props": {"x": 7}}]
            session.take({**welcome, "applied": ["c1"], "objects": [{**NOTE, "x": 7, "text": "Dinner"}, dict(STROKE)]})
        self.assertEqual([(c["by"], c["props"]) for c in session.changes({})["changed"]], [(None, {"text": "Dinner"})])


class OlderJoinTest(unittest.TestCase):
    def test_a_join_from_before_refuses_it(self):
        # Such a `join` refuses a command it does not know, and would answer `read` with the whole board.
        with mock.patch("room.ask", return_value={}) as asked, contextlib.redirect_stdout(io.StringIO()):
            main(["read", "--changes", "--full"])
        self.assertEqual(asked.call_args[0][0]["do"], "changes")
        session = Session("http://localhost/r/" + "0" * 8 + "-0000-0000-0000-" + "0" * 12, "Claude")
        session.connected = True
        with self.assertRaisesRegex(Refused, "does not know this command; leave and join again"):
            session.answer({"do": "not-there-yet"})


class KeyTest(RoomCase):
    def state(self) -> dict[str, Any]:
        return json.loads((self.folder / "state" / "room.json").read_text(encoding="utf-8"))

    def test_another_program_without_the_key(self):
        self.join()
        for request in (b'{"do":"read"}\n', b'{"do":"read","key":"guess"}\n', b"GET / HTTP/1.1\r\n\r\n", b'["key"]\n', b"\xff\n"):
            with self.subTest(request=request), socket.create_connection(("127.0.0.1", self.state()["port"]), timeout=5) as line:
                line.sendall(request)
                with line.makefile("rb") as reader:
                    try:
                        answer = reader.read()
                    except ConnectionResetError:
                        answer = b""
                self.assertEqual(answer, b"")
        self.assertEqual(self.names(), ["Stefan", "Claude (AI)"])
        self.ok("read")

    @unittest.skipIf(os.name == "nt", "on Windows the user's folder itself is closed to others")
    def test_only_the_user_can_read_the_key(self):
        self.join()
        self.assertEqual((self.folder / "state" / "room.json").stat().st_mode & 0o777, 0o600)
        self.assertEqual((self.folder / "state").stat().st_mode & 0o777, 0o700)

    def test_a_file_left_by_a_crash(self):
        joined = self.join()
        joined.kill()
        joined.communicate()
        self.assertTrue((self.folder / "state" / "room.json").exists())
        self.assertIn("not in a room", self.refused("read"))
        again = self.start()
        self.assertIn("in the room", again.stdout.readline())
        self.ok("read")

    def test_read_tells_how_large_a_text_is(self):
        self.join()
        shrunk = {"id": "s", "type": "shape", "shape": "rect", "x": 0, "y": 500, "w": 120, "h": 60, "text": "Orders all changes and keeps the board"}
        self.ok("change", "-", stdin=[{"add": {"id": "t", "type": "text", "x": 0, "y": 300, "text": "Quarterly plan"}}, {"add": shrunk}, {"add": {**shrunk, "id": "f", "x": 500, "text": "Fits"}}])
        read = {o.get("goes_by"): o for o in self.ok("read")["objects"]}
        self.assertEqual(read["t"]["estimate"]["h"], 30)
        self.assertAlmostEqual(read["t"]["estimate"]["w"], 160, delta=10)
        self.assertNotIn("w", read["t"])
        self.assertLess(read["s"]["estimate"]["textSize"], 18)
        self.assertNotIn("estimate", read["f"])

    def test_a_change_answers_with_warnings_unless_told_not_to(self):
        self.join()
        add = {"add": {"id": "a", "type": "shape", "shape": "rect", "x": 150, "y": 150, "w": 200, "h": 100}}
        found = self.ok("change", "-", stdin=[add])["warnings"]
        self.assertEqual(len(found), 1)
        self.assertIn('the note note-1 ("Lunch") and "a" partly cover each other', found[0])
        self.assertEqual(len(self.room.objects), 3)
        self.assertNotIn("warnings", self.ok("change", "-", "--no-warnings", stdin=[{"set": "a", "props": {"x": 160}}]))
        self.assertEqual(self.ok("change", "-", stdin=[{"set": "a", "props": {"x": 300}}])["warnings"], [])

    def test_an_outline_that_does_not_count_in_a_try_and_a_change(self):
        self.join()
        add = {"add": {"id": "off", "type": "shape", "shape": "rect", "x": 900, "y": 900, "w": 80, "h": 40, "outline": "none"}}
        tried, made = self.ok("change", "-", "--try", stdin=[add]), self.ok("change", "-", stdin=[add])
        self.assertIn('"off" is drawn with a solid outline', tried["warnings"][0])
        self.assertEqual(made["warnings"], tried["warnings"])
        self.assertEqual(self.ok("change", "-", stdin=[{"set": "off", "props": {"fill": "#a5d8ff"}}])["warnings"], [])
        self.assertEqual(self.ok("change", "-", "--try", stdin=[{"set": "off", "props": {"fill": None}}])["warnings"], tried["warnings"])

    def test_a_moved_frame_in_a_try_and_places_beside_sizes(self):
        self.join()
        words = {"type": "text", "x": 40, "y": 30, "text": "Quarterly plan", "frame": "lane"}
        self.ok("change", "-", stdin=[{"add": {"id": "lane", "type": "frame", "name": "Lane", "x": 500, "y": 500, "w": 600, "h": 400}}, {"relative": True, "add": {"id": "t", **words}}])
        read = next(o for o in self.ok("read", "--relative")["objects"] if o.get("goes_by") == "t")
        self.assertEqual((read["relative"], read["x"], read["y"], read["estimate"]["h"]), (True, 40, 30, 30))
        tried = self.ok("change", "-", "--try", stdin=[{"set": "lane", "props": {"x": 900}}, {"relative": True, "add": {"id": "new", **words, "y": 200}}])
        self.assertEqual(list(tried["estimates"]), ["new"])
        self.assertEqual(tried["warnings"], [])

    def test_try_changes_nothing(self):
        self.join()
        text = {"add": {"id": "t", "type": "text", "x": 150, "y": 100, "text": "Quarterly plan"}}
        tried = self.ok("change", "-", "--try", stdin=[text])
        self.assertTrue(tried["changed_nothing"])
        self.assertEqual(tried["estimates"]["t"]["h"], 30)
        self.assertIn('"t" partly cover each other', tried["warnings"][0])
        self.assertEqual(len(self.room.objects), 2)
        # Neither the name nor a step to take back is left of it.
        self.assertIn("no object has an id that starts with 't'", self.refused("change", "-", stdin=[{"set": "t", "props": {"x": 0}}]))
        self.assertIn("no change of yours", self.refused("undo"))
        self.assertIn("shape is missing", self.refused("change", "-", "--try", stdin=[{"add": {"type": "shape"}}]))


if __name__ == "__main__":
    unittest.main()
