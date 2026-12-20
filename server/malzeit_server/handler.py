"""The HTTP request handler: serves the files of the built app and the room interface."""

from __future__ import annotations

import contextlib
import json
import os
import queue
import re
import socket
import sys
from http.server import SimpleHTTPRequestHandler
from typing import ClassVar
from urllib.parse import parse_qs, urlsplit

from malzeit_server.rooms import MAX_REQUEST, PICTURE_NAME, MessageError, Room, decode, version_from_query

# Set explicitly: on Windows, Python takes content types from the registry, where .js is
# sometimes text/plain, and browsers refuse to run module scripts served that way.
CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".wasm": "application/wasm",
    ".woff2": "font/woff2",
    ".png": "image/png",
    ".ico": "image/x-icon",
}

# Vite puts hashed file names under assets/, so their content never changes.
LONG_CACHE = "public, max-age=31536000, immutable"

_UUID = r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"
ROOM_PAGE = re.compile(r"^/r/%s/?$" % _UUID)
ROOM_EVENTS = re.compile(r"^/api/rooms/%s/events$" % _UUID)
ROOM_MESSAGES = re.compile(r"^/api/rooms/%s/messages$" % _UUID)
# Any last part, so that a wrong picture name gets a 400 that says why rather than a 404.
ROOM_PICTURE = re.compile(r"^/api/rooms/%s/pictures/([^/]*)$" % _UUID)


class AppHandler(SimpleHTTPRequestHandler):
    """Serves the app folder given as `directory`, without listings or paths outside it."""

    server_version = "malzeit"
    sys_version = ""
    extensions_map: ClassVar[dict[str, str]] = {**SimpleHTTPRequestHandler.extensions_map, **CONTENT_TYPES}
    # Keeps connections open between requests: a browser in a room posts every 33 ms.
    protocol_version = "HTTP/1.1"

    def setup(self):
        super().setup()
        # Small event writes would otherwise wait for the browser's delayed acknowledgement,
        # 40 ms on Linux and up to 200 ms on Windows (design of add-collaboration).
        with contextlib.suppress(OSError):
            self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)

    def send_head(self):
        path = self.translate_path(self.path)
        if not _inside(path, self.directory):
            self.send_error(404)
            return None
        # Only the app's root is a folder that answers (with index.html); any other would
        # redirect or list, which the app never needs.
        if os.path.isdir(path) and urlsplit(self.path).path != "/":
            self.send_error(404)
            return None
        return super().send_head()

    # --- rooms (server and rooms specs) --------------------------------------------------

    def do_GET(self):
        path = urlsplit(self.path).path
        if ROOM_PAGE.match(path):
            # A room link is the app's page; whether the room exists, the app asks itself.
            self.path = "/"
            return super().do_GET()
        events = ROOM_EVENTS.match(path)
        if events:
            return self._events(events.group(1))
        picture = ROOM_PICTURE.match(path)
        if picture:
            return self._picture(picture.group(1), picture.group(2))
        if path == "/api/addresses":
            return self._json(200, {"links": self.server.colleague_urls()})
        if path.startswith("/api/"):
            return self.send_error(404)
        return super().do_GET()

    def do_HEAD(self):
        if urlsplit(self.path).path.startswith("/api/"):
            return self.send_error(405)
        return super().do_HEAD()

    def do_POST(self):
        path = urlsplit(self.path).path
        messages = ROOM_MESSAGES.match(path)
        if path != "/api/rooms" and not messages:
            return self.send_error(404)
        try:
            body = self._read_json()
            if messages:
                room = self._room(messages.group(1))
                if not isinstance(body, dict):
                    raise MessageError("a batch is an object with client, version and messages")
                room.handle(body.get("client"), body.get("messages"), body.get("version"))
                return self._empty(204)
            if not isinstance(body, dict):
                raise MessageError("a new room is an object with objects and version")
            room = self.server.rooms.create(body.get("objects"), body.get("version"))
            return self._json(201, {"id": room.id})
        except MessageError as error:
            return self.send_error(error.status, str(error))

    def do_PUT(self):
        picture = ROOM_PICTURE.match(urlsplit(self.path).path)
        if not picture:
            return self.send_error(404)
        try:
            room = self._room(picture.group(1))
            room.put_picture(picture.group(2), self._read_body())
            return self._empty(204)
        except MessageError as error:
            return self.send_error(error.status, str(error))

    def _picture(self, room_id: str, name: str) -> None:
        """The bytes of a picture of a room's images; they never change (server spec, "Room
        pictures")."""
        try:
            room = self._room(room_id)
            if not PICTURE_NAME.match(name):
                raise MessageError("a picture's name is the 64 hex digits of its SHA-256 hash")
            found = room.picture(name)
            if found is None:
                raise MessageError("no such picture", 404)
        except MessageError as error:
            return self.send_error(error.status, str(error))
        kind, data = found
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self._long_cache = True
        self.end_headers()
        self.wfile.write(data)

    def _room(self, room_id: str) -> Room:
        room = self.server.rooms.get(room_id)
        if room is None:
            raise MessageError("no such room", 404)
        return room

    def _read_body(self) -> bytes:
        length = self.headers.get("Content-Length")
        if length is None or not length.isdigit():
            raise MessageError("a length is needed", 411)
        if int(length) > MAX_REQUEST:
            self.close_connection = True
            raise MessageError("the request is larger than %d bytes" % MAX_REQUEST, 413)
        return self.rfile.read(int(length))

    def _read_json(self):
        return decode(self._read_body())

    def _json(self, status: int, data) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _empty(self, status: int) -> None:
        self.send_response(status)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _events(self, room_id: str) -> None:
        """The event stream of one person in a room (Server-Sent Events, ADR-6HPH4VR6)."""
        query = parse_qs(urlsplit(self.path).query)
        try:
            room = self._room(room_id)
            client = query.get("client", [""])[0]
            version = version_from_query(query.get("version", [""])[0])
            stream = room.join(client, query.get("name", [""])[0], version)
        except MessageError as error:
            return self.send_error(error.status, str(error))
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("X-Accel-Buffering", "no")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        # A browser that stops reading holds this thread in its write; when the room ends the
        # stream, shutting the connection down ends that write.
        stream.on_end(self._hang_up)
        keepalive = self.server.rooms.keepalive
        try:
            while True:
                try:
                    data = stream.get(timeout=keepalive)
                except queue.Empty:
                    data = ": keep-alive\n\n"
                if data is None:
                    break
                self.wfile.write(data.encode("utf-8"))
        except OSError:
            pass
        finally:
            room.close_stream(client, stream)

    def _hang_up(self) -> None:
        with contextlib.suppress(OSError):
            self.connection.shutdown(socket.SHUT_RDWR)

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        # A room's picture is named by its hash, so it never changes either.
        long_cache, self._long_cache = getattr(self, "_long_cache", False), False
        if self.path.startswith("/assets/") or long_cache:
            self.send_header("Cache-Control", LONG_CACHE)
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        method, _, rest = self.requestline.partition(" ")
        target = rest.rsplit(" ", 1)[0]
        # A browser in a room posts its pointer every 33 ms; only refusals are worth a line.
        if ROOM_MESSAGES.match(urlsplit(target).path) and str(getattr(code, "value", code)).startswith("2"):
            return
        self.log_message("%s %s %s", method, target, getattr(code, "value", code))

    def log_message(self, format, *args):
        if getattr(self.server, "quiet", False):
            return
        sys.stderr.write("%s %s\n" % (self.address_string(), format % args))


def _inside(path: str, root: str) -> bool:
    """Whether `path`, with symlinks resolved, lies in the folder `root`."""
    real = os.path.realpath(path)
    base = os.path.realpath(root)
    return real == base or real.startswith(base + os.sep)
