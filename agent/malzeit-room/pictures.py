"""Picture files for images that the agent adds (room-agent spec, "Add an image from a file"): what a file is, how
large its image gets, and the bytes that go to the room. A picture is uploaded as it is in the file, without what
its metadata tells about a photo; making it smaller would need more than Python's standard library (ADR-6JE60WXC).
"""

from __future__ import annotations

import hashlib
import os
import re
import stat
import struct
from typing import Any, NamedTuple

MAX_BYTES = 4 * 1024 * 1024
MAX_PIXELS = 16_000_000
"""The largest picture a room takes (server/malzeit_server/rooms.py)."""
MAX_NEW = (1536, 864)
"""How wide and high an image gets by itself: 80% of a full HD screen, as the app takes 80% of the board in view
(web/src/engine/picture.ts). How large anybody's window is, a room does not tell."""

PNG, JPEG = b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff"
PNG_TOLD = (b"tEXt", b"zTXt", b"iTXt", b"eXIf", b"tIME")
"""The chunks of a PNG that say something about the picture and are not needed to draw it."""
IN_SCAN = re.compile(rb"\xff[^\x00\xff\xd0-\xd7]")
"""What ends the data of a JPEG's scan: a marker other than a restart. A 255 in the data has a 0 after it."""
TURN = 0x0112
"""The Exif entry that says how a camera was held; from 5 on, the picture is on its side."""


class NoPicture(Exception):
    """A file cannot become an image; the message names the file and says why."""


class Picture(NamedTuple):
    file: str
    type: str
    data: bytes
    """What goes to the room."""
    width: int
    height: int
    """Its size as a browser shows it."""

    @property
    def hash(self) -> str:
        return hashlib.sha256(self.data).hexdigest()

    @property
    def name(self) -> str:
        """What an image calls it (ADR-6J5CE0H3)."""
        return "sha256-" + self.hash

    def sized(self, image: dict[str, Any]) -> dict[str, Any]:
        """`image` with the `w` and `h` it leaves out: from the other one by the picture's proportions, or without
        both one unit a pixel, made smaller to fit MAX_NEW."""
        scale = min(1.0, MAX_NEW[0] / self.width, MAX_NEW[1] / self.height)
        for key, pixels in (("w", self.width), ("h", self.height)):
            given = image.get(key)
            if isinstance(given, (int, float)) and not isinstance(given, bool) and given > 0:
                scale = given / pixels
        natural = {"w": self.width * scale, "h": self.height * scale}
        # Not down to 0, which no image can have.
        return {**{key: round(v, 3) or v for key, v in natural.items()}, **image}


def read(file: str) -> Picture:
    """The picture in `file`. Raises NoPicture when a room would not take it."""
    try:
        if not stat.S_ISREG(os.stat(file).st_mode):
            raise NoPicture("%s is no file" % file)
        with open(file, "rb") as opened:
            data = opened.read(MAX_BYTES + 1)
    except (OSError, ValueError) as error:
        raise NoPicture("%s cannot be read: %s" % (file, getattr(error, "strerror", None) or error)) from None
    if not data.startswith((PNG, JPEG)):
        raise NoPicture("%s is neither a PNG nor a JPEG" % file)
    if len(data) > MAX_BYTES:
        raise NoPicture("%s is larger than %d MB, the most a picture may have; the tool cannot make it smaller" % (file, MAX_BYTES // 1024 ** 2))
    kind = "image/png" if data.startswith(PNG) else "image/jpeg"
    kept, width, height = _png(data) if kind == "image/png" else _jpeg(data)
    if not width or not height:
        raise NoPicture("%s is damaged: it does not say how large the picture is" % file)
    if width * height > MAX_PIXELS:
        raise NoPicture(
            "%s has %d x %d pixels, more than the %d million a picture may have; the tool cannot make it smaller" % (file, width, height, MAX_PIXELS // 1_000_000)
        )
    return Picture(file, kind, kept, width, height)


def _png(data: bytes) -> tuple[bytes, int, int]:
    """The PNG `data` without its metadata, and its width and height, 0 for none."""
    if len(data) < 24:
        return data, 0, 0
    kept, at = [data[:8]], 8
    while at + 12 <= len(data):
        kind, end = data[at + 4 : at + 8], at + 12 + int.from_bytes(data[at : at + 4], "big")
        if kind not in PNG_TOLD:
            kept.append(data[at:end])
        at = end
        if kind == b"IEND":
            break
    else:
        kept.append(data[at:])  # cut short: a browser shows what there is
    return b"".join(kept), int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")


def _jpeg(data: bytes) -> tuple[bytes, int, int]:
    """The JPEG `data` without its metadata but for how the camera was held, and its width and height as a
    browser shows them, 0 for none."""
    kept, at = [data[:2]], 2
    width = height = turn = 0
    while at + 4 <= len(data) and data[at] == 0xFF:
        marker = data[at + 1]
        if marker == 0xFF:  # a byte that only fills
            at += 1
            continue
        if marker in (0x01, 0xD8) or 0xD0 <= marker <= 0xD7:  # these have no length
            kept.append(data[at : at + 2])
            at += 2
            continue
        if marker == 0xD9:
            break
        end = at + 2 + int.from_bytes(data[at + 2 : at + 4], "big")
        body = data[at + 4 : end]
        if marker == 0xDA:
            after = IN_SCAN.search(data, end)
            end = after.start() if after else len(data)
        elif 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC) and not width:
            height, width = int.from_bytes(body[1:3], "big"), int.from_bytes(body[3:5], "big")
        if marker == 0xE1 and not turn and body.startswith(b"Exif\0\0"):
            turn = _turn(body[6:])
            if turn > 1:
                kept.append(_exif(turn))
        # Of the application's segments only those with which the picture is drawn: JFIF, a colour profile, Adobe's.
        if not (0xE0 <= marker <= 0xEF or marker == 0xFE) or marker in (0xE0, 0xEE) or body.startswith(b"ICC_PROFILE\0"):
            kept.append(data[at:end])
        at = end
    if data[at : at + 2] == b"\xff\xd9":
        kept.append(b"\xff\xd9")  # what follows belongs to the camera, such as a second picture
    else:
        kept.append(data[at:])
    return b"".join(kept), *((height, width) if turn >= 5 else (width, height))


def _turn(tiff: bytes) -> int:
    """How the camera was held, 1 to 8, as the Exif data `tiff` says it; 1, upright, when it does not."""
    order = {b"II": "<", b"MM": ">"}.get(tiff[:2])
    if order is None:
        return 1
    try:
        (start,) = struct.unpack_from(order + "I", tiff, 4)
        (count,) = struct.unpack_from(order + "H", tiff, start)
        for n in range(count):
            tag, kind, _, value = struct.unpack_from(order + "HHIH", tiff, start + 2 + 12 * n)
            if tag == TURN:
                return value if kind == 3 and 1 <= value <= 8 else 1
    except struct.error:
        pass  # cut short
    return 1


def _exif(turn: int) -> bytes:
    """The segment that says only how the camera was held."""
    body = b"Exif\0\0MM\0*" + struct.pack(">IHHHIHHI", 8, 1, TURN, 3, 1, turn, 0, 0)
    return b"\xff\xe1" + struct.pack(">H", len(body) + 2) + body
