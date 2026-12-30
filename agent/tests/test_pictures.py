"""Images from files: what the tool makes of a picture file, and how it gets into a room of the real server
(room-agent spec, "Add an image from a file")."""

from __future__ import annotations

import os
import struct
import tempfile
import unittest
import zlib
from pathlib import Path
from typing import Any
from unittest import mock

from tests.test_board import changed
from tests.test_room import NOTE, RoomCase

from malzeit_server import rooms
from board import Refused, prepare
from pictures import MAX_BYTES, MAX_PIXELS, NoPicture, read


def chunk(kind: bytes, body: bytes = b"") -> bytes:
    return struct.pack(">I", len(body)) + kind + body + struct.pack(">I", zlib.crc32(kind + body))


def png(width: int = 800, height: int = 600, *more: bytes) -> bytes:
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)) + b"".join(more) + chunk(b"IDAT", b"data") + chunk(b"IEND")


def segment(marker: int, body: bytes) -> bytes:
    return bytes((0xFF, marker)) + struct.pack(">H", len(body) + 2) + body


def exif(turn: int, order: str = "<", place: bytes = b"") -> bytes:
    """An Exif segment as a camera writes it, with an entry before the one for how it was held."""
    entries = struct.pack(order + "HHII", 0x0100, 4, 1, 4000) + struct.pack(order + "HHIHH", 0x0112, 3, 1, turn, 0)
    return segment(0xE1, b"Exif\0\0" + (b"II" if order == "<" else b"MM") + struct.pack(order + "HIH", 42, 8, 2) + entries + bytes(4) + place)


JFIF = segment(0xE0, b"JFIF\0\x01\x01\0\0\x01\0\x01\0\0")
SCAN = segment(0xDA, b"\x01\x01\0\0\x3f\0") + b"\x12\xff\x00\x34\xff\xd0\x56"


def frame(width: int, height: int) -> bytes:
    return segment(0xC2, struct.pack(">BHHB", 8, height, width, 1) + b"\x01\x11\0")


def jpeg(width: int = 800, height: int = 600, *more: bytes, after: bytes = b"") -> bytes:
    return b"\xff\xd8" + JFIF + b"".join(more) + frame(width, height) + SCAN + segment(0xC4, b"table") + SCAN + b"\xff\xd9" + after


class Files(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.folder = Path(temporary.name)

    def file(self, data: bytes, name: str = "picture") -> str:
        (self.folder / name).write_bytes(data)
        return str(self.folder / name)

    def image(self, data: bytes, **more: Any) -> dict[str, Any]:
        """The image that a list with a file of `data` adds."""
        return changed([], [{"add": {"type": "image", "file": self.file(data), "x": 0, "y": 0, **more}}])[0][0]


class ReadTest(Files):
    def test_the_content_says_what_a_file_is(self):
        self.assertEqual(read(self.file(png(), "a.jpg"))[1:], ("image/png", png(), 800, 600))
        self.assertEqual(read(self.file(jpeg(), "b.png"))[1:], ("image/jpeg", jpeg(), 800, 600))

    def test_a_png_loses_what_it_tells(self):
        told = [chunk(b"tEXt", b"Author\0Stefan"), chunk(b"iTXt", b"XML:com.adobe.xmp\0"), chunk(b"zTXt", b"x"), chunk(b"eXIf", b"MM"), chunk(b"tIME", b"1234567")]
        drawn = [chunk(b"iCCP", b"profile"), chunk(b"gAMA", b"1234")]
        self.assertEqual(read(self.file(png(800, 600, *told, *drawn) + b"more")).data, png(800, 600, *drawn))

    def test_a_photo_loses_its_place_and_stays_turned(self):
        drawn = [segment(0xE2, b"ICC_PROFILE\0\x01\x01profile"), segment(0xEE, b"Adobe\0d\0\0\0\0\x01")]
        told = [segment(0xE1, b"http://ns.adobe.com/xap/1.0/\0home"), segment(0xED, b"Photoshop"), segment(0xE2, b"MPF\0"), segment(0xFE, b"words")]
        for order in "<>":
            for turn in range(1, 9):
                with self.subTest(order=order, turn=turn):
                    picture = read(self.file(jpeg(800, 600, exif(turn, order, b"52.5 N 13.4 E"), *told, *drawn, after=b"\xff\xd8 a second picture")))
                    upright = [] if turn == 1 else [segment(0xE1, b"Exif\0\0MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01" + struct.pack(">HHI", turn, 0, 0))]
                    self.assertEqual(picture.data, jpeg(800, 600, *upright, *drawn))
                    self.assertEqual((picture.width, picture.height), (600, 800) if turn >= 5 else (800, 600))
                    # Read again, it is as it was.
                    self.assertEqual(read(self.file(picture.data))[1:], picture[1:])

    def test_strange_exif_data_turns_nothing(self):
        for body in (b"", b"II", b"XX*\0\x08\0\0\0", b"II*\0\xff\xff\xff\xff", b"II*\0\x08\0\0\0\xff\xff", exif(9)[10:], exif(0)[10:]):
            with self.subTest(body=body):
                picture = read(self.file(jpeg(800, 600, segment(0xE1, b"Exif\0\0" + body))))
                self.assertEqual((picture.data, picture.width), (jpeg(), 800))

    def test_a_file_cut_short_keeps_what_there_is(self):
        for whole, end in ((png(), 60), (jpeg(), len(jpeg()) - 20)):
            self.assertEqual(read(self.file(whole[:end])).data, whole[:end])

    def refused(self, file: str) -> str:
        with self.assertRaises(NoPicture) as caught:
            read(file)
        self.assertIn(file, str(caught.exception))
        return str(caught.exception)

    def test_what_is_no_picture_is_refused(self):
        self.assertIn("neither a PNG nor a JPEG", self.refused(self.file(b"Hello", "picture.png")))
        self.assertIn("neither a PNG nor a JPEG", self.refused(self.file(b"GIF89a" + bytes(MAX_BYTES))))
        self.assertIn("neither", self.refused(self.file(b"")))
        self.assertIn("is no file", self.refused(str(self.folder)))
        self.assertIn("cannot be read", self.refused(str(self.folder / "missing.png")))
        for damaged in (png()[:20], png(0, 5), b"\xff\xd8\xff\xd9", b"\xff\xd8\xff\xe0", jpeg(5, 0)):
            self.assertIn("damaged", self.refused(self.file(damaged)))

    @unittest.skipUnless(hasattr(os, "mkfifo"), "Windows has no such files")
    def test_a_pipe_does_not_hold_up_the_tool(self):
        os.mkfifo(str(self.folder / "pipe"))
        self.assertIn("is no file", self.refused(str(self.folder / "pipe")))

    def test_the_limits_are_those_of_the_server(self):
        self.assertEqual((MAX_BYTES, MAX_PIXELS), (rooms.MAX_PICTURE, rooms.MAX_PICTURE_PIXELS))
        full = png(4000, 4000)
        full += bytes(MAX_BYTES - len(full))
        self.assertEqual(read(self.file(full)).width, 4000)
        self.assertIn("larger than 4 MB", self.refused(self.file(full + b"\0")))
        for data in (png(4001, 4000), jpeg(8000, 6000), jpeg(6000, 8000, exif(6))):
            self.assertIn("16 million", self.refused(self.file(data)))

    def test_the_server_takes_what_is_uploaded(self):
        for data in (png(800, 600, chunk(b"tEXt", b"x")), jpeg(800, 600, exif(6))):
            picture = read(self.file(data))
            self.assertEqual(rooms.check_picture(picture.hash, picture.data), picture.type)


class SizeTest(Files):
    def size(self, data: bytes, **more: Any) -> tuple[float, float]:
        image = self.image(data, **more)
        return image["w"], image["h"]

    def test_without_a_size(self):
        self.assertEqual(self.size(png(800, 600)), (800, 600))
        self.assertEqual(self.size(png(3840, 2160)), (1536, 864))
        self.assertEqual(self.size(png(4000, 500)), (1536, 192))
        self.assertEqual(self.size(png(500, 4000)), (108, 864))
        self.assertEqual(self.size(jpeg(800, 600, exif(6))), (600, 800))

    def test_with_one_side_or_both(self):
        self.assertEqual(self.size(png(), w=400), (400, 300))
        self.assertEqual(self.size(png(), h=1200), (1600, 1200))
        self.assertEqual(self.size(jpeg(800, 600, exif(8)), w=300), (300, 400))
        self.assertEqual(self.size(png(), w=100, h=100), (100, 100))
        self.assertGreater(self.size(png(10_000_000, 1), w=1)[1], 0)

    def test_it_is_as_a_pasted_image(self):
        image = self.image(png())
        self.assertEqual({k: v for k, v in image.items() if k not in ("id", "picture")}, {"type": "image", "x": 0, "y": 0, "w": 800, "h": 600, "keepRatio": True})

    def test_mistakes(self):
        file = self.file(png())
        for more, told in (
            ({"file": file, "w": 0}, "w has to be a number above 0"),
            ({"file": file, "h": "10"}, "h has to be a number above 0"),
            ({"file": file, "picture": "sha256-" + "a" * 64}, "a file or a picture, not both"),
            ({"file": 5}, "path of a PNG or JPEG"),
            ({"file": ""}, "path of a PNG or JPEG"),
            ({"file": file, "type": "note", "text": ""}, 'a note has no "file"'),
        ):
            with self.subTest(more=more), self.assertRaises(Refused) as caught:
                prepare([], [{"add": {"type": "image", "x": 0, "y": 0, **more}}])
            self.assertIn(told, str(caught.exception))
            self.assertEqual(str(caught.exception).count("\n"), 1)

    def test_an_arrow_to_an_image_without_its_file_is_no_second_mistake(self):
        with self.assertRaises(Refused) as caught:
            prepare([], [{"add": {"id": "a", "type": "image", "file": "gone.png", "x": 0, "y": 0}}, {"add": {"type": "connector", "x1": 0, "y1": 0, "end": "a"}}, {"set": "a", "props": {"x": 5}}])
        self.assertEqual(str(caught.exception).count("\n"), 1)
        self.assertIn("  0: gone.png cannot be read", str(caught.exception))

    def test_another_file_for_an_image_on_the_board(self):
        image = self.image(png())
        with self.assertRaises(Refused) as caught:
            prepare([image], [{"set": image["id"], "props": {"file": self.file(png())}}])
        self.assertIn("only a new image takes a file", str(caught.exception))

    def test_only_what_is_shown_goes_up(self):
        add = {"add": {"id": "a", "type": "image", "file": self.file(png()), "x": 0, "y": 0}}
        self.assertEqual(len(prepare([], [add]).pictures), 1)
        self.assertEqual(prepare([], [add, {"remove": "a"}]).pictures, {})

    def test_places_count_with_the_size_of_the_picture(self):
        file = self.file(png(400, 200))
        board, names = changed([], [
            {"add": {"id": "f", "type": "frame", "name": "F", "x": 1000, "y": 500, "w": 900, "h": 900}},
            {"relative": True, "add": {"id": "a", "type": "image", "file": file, "x": 10, "y": 20, "frame": "f"}},
            {"add": {"type": "connector", "x1": 0, "y1": 620, "end": "a"}},
        ])
        image, line = (next(o for o in board if o["type"] == kind) for kind in ("image", "connector"))
        self.assertEqual((image["x"], image["y"], line["x2"], line["y2"]), (1010, 520, 1010, 620))


class RoomTest(RoomCase):
    def setUp(self):
        super().setUp()
        self.work = self.folder / "work"
        self.work.mkdir()
        (self.work / "shot.png").write_bytes(png())
        self.puts: list[str] = []
        put = self.room.put_picture

        def counted(name: str, data: bytes) -> None:
            # The change comes after its picture.
            self.assertNotIn("sha256-" + name, [o.get("picture") for o in self.room.objects])
            self.puts.append(name)
            put(name, data)

        self.room.put_picture = counted

    def run_tool(self, *arguments: str, stdin: Any = None):
        """As an agent runs it that works in the folder `work`, in which `join` does not run."""
        if arguments[0] != "change":
            return super().run_tool(*arguments, stdin=stdin)
        before = os.getcwd()
        os.chdir(self.work)
        self.addCleanup(os.chdir, before)
        try:
            return super().run_tool(*arguments, stdin=stdin)
        finally:
            os.chdir(before)

    def stefan_draws(self, *patches: dict[str, Any]) -> Any:
        """While Stefan does `patches` during the upload of a picture. The upload ends when the tool has heard of them, which it can tell
        by an object that comes with them: `point` finds it, beside the `change` that waits."""
        put = self.room.put_picture

        def meanwhile(name: str, data: bytes) -> None:
            put(name, data)
            self.stefan(*patches, {"add": {**NOTE, "id": "heard", "x": 9000}})
            self.until(lambda: self.run_tool("point", "heard", "--seconds", "1").returncode == 0)
            self.stefan({"remove": "heard"})

        return mock.patch.object(self.room, "put_picture", meanwhile)

    @staticmethod
    def shot(**more: Any) -> dict[str, Any]:
        return {"add": {"id": "shot", "type": "image", "file": "shot.png", "x": 0, "y": 300, **more}}

    def test_a_screenshot_from_the_project(self):
        self.join()
        answer = self.ok("change", "-", stdin=[self.shot()])
        self.assertEqual(answer["images"], {"shot": {"w": 800, "h": 600}})
        image = self.room.objects[-1]
        self.assertEqual((image["id"], image["w"], image["h"]), (answer["added"]["shot"], 800, 600))
        self.assertEqual(self.room.picture(image["picture"][len("sha256-"):]), ("image/png", png()))
        self.ok("undo")
        self.assertEqual(len(self.room.objects), 2)

    def test_the_same_file_twice(self):
        self.join()
        self.ok("change", "-", stdin=[self.shot(), self.shot(id="again", x=900)])
        self.ok("change", "-", stdin=[self.shot(id="later", x=1800)])
        self.assertEqual(len({o["picture"] for o in self.room.objects[2:]}), 1)
        self.assertEqual((len(self.room.objects), len(self.puts)), (5, 1))

    def test_a_mistake_beside_the_picture(self):
        self.join()
        told = self.refused("change", "-", stdin=[self.shot(), {"add": {"type": "note", "x": 0, "y": 0, "text": "", "color": "teal"}}, self.shot(id="b", file="gone.png")])
        self.assertIn("  1: color has to be one of", told)
        self.assertIn("  2: %s cannot be read" % (self.work / "gone.png"), told)
        self.assertEqual((len(self.room.objects), self.puts), (2, []))

    def test_try_an_image_from_a_file(self):
        self.join()
        tried = self.ok("change", "-", "--try", stdin=[self.shot(w=400)])
        self.assertEqual((tried["images"], tried["changed_nothing"]), ({"shot": {"w": 400, "h": 300}}, True))
        self.assertIn("cannot be read", self.refused("change", "-", "--try", stdin=[self.shot(file="gone.png")]))
        self.assertEqual((len(self.room.objects), self.puts), (2, []))

    def test_the_agents_picture_and_a_full_room(self):
        self.join()
        self.room.picture_limit = len(png()) - 1
        told = self.refused("change", "-", stdin=[self.shot()])
        self.assertIn("nothing was changed; %s was refused: the room has no space left" % (self.work / "shot.png"), told)
        self.assertIn("100 MB", told)
        self.assertEqual(self.room.objects, [NOTE, self.room.objects[1]])
        # With space again, the same list works: the refused picture does not count as there.
        self.room.picture_limit = 1000
        self.ok("change", "-", stdin=[self.shot()])

    def test_others_draw_during_the_upload(self):
        self.join()
        with self.stefan_draws({"set": "note-1", "props": {"x": 5000, "y": 5000}}):
            self.ok("change", "-", stdin=[self.shot(), {"add": {"id": "line", "type": "connector", "x1": 0, "y1": 0, "end": "note-1"}}])
        line = next(o for o in self.room.objects if o["type"] == "connector")
        self.assertEqual((line["x2"], line["y2"]), (5000, 5100))

    def test_an_image_of_the_agent_is_no_change_by_others(self):
        self.join()
        self.ok("read")
        put = self.room.put_picture

        def meanwhile(name: str, data: bytes) -> None:
            put(name, data)
            self.stefan({"set": "note-1", "props": {"text": "Dinner"}})

        with mock.patch.object(self.room, "put_picture", meanwhile):
            answer = self.ok("change", "-", stdin=[self.shot()])
        self.assertEqual(answer["others_changed"], 1)
        told = self.ok("read", "--changes")
        self.assertEqual((told["added"], [c["id"] for c in told["changed"]]), ([], ["note-1"]))
        # What Stefan makes of the image is his.
        self.stefan({"set": answer["added"]["shot"], "props": {"w": 400, "h": 300}})
        told = self.ok("read", "--changes")
        self.assertEqual([(c["goes_by"], c["by"], c["props"]) for c in told["changed"]], [("shot", "Stefan", {"w": 400, "h": 300})])

    def test_a_new_picture_in_place_of_a_frame(self):
        self.join()
        self.ok("read")
        lane = {"add": {"id": "lane", "type": "frame", "name": "Lane", "x": 1000, "y": 0, "w": 900, "h": 900}}
        inside = {"add": {"id": "a", "type": "note", "x": 1010, "y": 10, "text": "Old", "frame": "lane"}}
        ids = self.ok("change", "-", stdin=[lane, inside])["added"]
        # One list, in which an image that goes with the frame is not uploaded.
        patches = [self.shot(id="brief", x=1100, frame="lane", file="other.png"), {"remove": "lane", "contents": True}, self.shot()]
        (self.work / "other.png").write_bytes(png(20, 10))
        together = [{"remove": "lane", "contents": True, "objects": 2}]
        tried = self.ok("change", "-", "--try", stdin=patches)
        self.assertEqual((tried["removed_together"], tried["images"], self.puts), (together, {"shot": {"w": 800, "h": 600}}, []))

        his = {"add": {**NOTE, "id": "his", "text": "Mine", "frame": ids["lane"]}}
        self.stefan(his)
        before = self.room.objects
        self.assertIn("Stefan added it", self.refused("change", "-", stdin=patches))
        self.assertEqual((self.room.objects, self.puts), (before, []))

        self.stefan({"remove": "his"})
        # What Stefan puts into the frame during the upload does not go unseen either.
        with self.stefan_draws(his):
            self.assertIn("Stefan added it", self.refused("change", "-", stdin=patches))
        self.assertEqual({o["id"] for o in self.room.objects}, {o["id"] for o in before})

        self.stefan({"remove": "his"})
        answer = self.ok("change", "-", stdin=patches)
        self.assertEqual((answer["removed_together"], answer["images"]), (together, {"shot": {"w": 800, "h": 600}}))
        self.assertEqual([o["id"] for o in self.room.objects], ["note-1", "ink-1", answer["added"]["shot"]])
        self.assertEqual(len(self.puts), 1)
        self.ok("undo")
        self.assertEqual({o["id"] for o in self.room.objects}, {"note-1", "ink-1", *ids.values()})


if __name__ == "__main__":
    unittest.main()
