"""The HTTP request handler: serves the files of the built app and the room interface."""

from __future__ import annotations

import contextlib
import ipaddress
import json
import os
import queue
import re
import socket
import sys
import time
from http.server import SimpleHTTPRequestHandler
from typing import ClassVar
from urllib.parse import parse_qs, urlsplit

from malzeit_server.info import info_page
from malzeit_server.rooms import (
    LARGE_REQUEST,
    MAX_PICTURE,
    MAX_REQUEST,
    PICTURE_NAME,
    REQUEST_TOO_LARGE,
    MessageError,
    Room,
    Stream,
    decode,
    version_from_query,
)
from malzeit_server.shortlink import only_this_machine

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

# Sent with every answer: the page may load, fetch and run only what comes from its own
# origin, and show data: pictures besides; no inline script or style, no eval (server spec,
# "The browser keeps the page to its own origin"; ADR-6HR8ZMTT).
CONTENT_SECURITY_POLICY = "; ".join(
    (
        "default-src 'self'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
    )
)

# Vite puts hashed file names under assets/, so their content never changes.
LONG_CACHE = "public, max-age=31536000, immutable"

_UUID = r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"
ROOM_PAGE = re.compile(r"^/r/%s/?$" % _UUID)
ROOM_EVENTS = re.compile(r"^/api/rooms/%s/events$" % _UUID)
ROOM_MESSAGES = re.compile(r"^/api/rooms/%s/messages$" % _UUID)
ROOM_SHORT_LINK = re.compile(r"^/api/rooms/%s/short-link$" % _UUID)
# Any last part, so that a wrong picture name gets a 400 that says why rather than a 404.
ROOM_PICTURE = re.compile(r"^/api/rooms/%s/pictures/([^/]*)$" % _UUID)

REQUEST_TIMEOUT = 30.0
"""Seconds a connection may go without sending or taking a byte before it is closed."""

MAX_SKIPPED = 100 * 1024 * 1024
"""The most bytes of a refused request that are read, and dropped, before the answer."""

PIECE = 64 * 1024
"""How many bytes of a refused body are read, or characters of an event written, at a time."""

REFUSAL = "Malzeit-Refusal"
"""The header of a refusal that says why, for programs (ADR-6J34Q8J8)."""

HELD = 1.0
"""Seconds between two looks whether a stream ended while its connection takes nothing."""

DEFAULT_PORTS = {"http": 80, "https": 443}


class AppHandler(SimpleHTTPRequestHandler):
    """Serves the app folder given as `directory`, without listings or paths outside it."""

    server_version = "malzeit"
    sys_version = ""
    extensions_map: ClassVar[dict[str, str]] = {**SimpleHTTPRequestHandler.extensions_map, **CONTENT_TYPES}
    # Keeps connections open between requests: a browser in a room posts every 33 ms.
    protocol_version = "HTTP/1.1"
    # A client that sends half a request, or less body than its Content-Length, would hold
    # its thread forever. An event stream only writes, and finds its socket ready unless the
    # browser stopped reading (server spec, "A connection that stalls is closed").
    timeout = REQUEST_TIMEOUT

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
        if self._refused():
            return None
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
        if path == "/info":
            return self._info()
        return super().do_GET()

    def do_HEAD(self):
        if self._refused():
            return None
        if urlsplit(self.path).path.startswith("/api/"):
            return self.send_error(405)
        if urlsplit(self.path).path == "/info":
            return self._info()
        return super().do_HEAD()

    def do_POST(self):
        if self._refused(changes=True):
            return None
        path = urlsplit(self.path).path
        messages = ROOM_MESSAGES.match(path)
        short_link = ROOM_SHORT_LINK.match(path)
        # While short links are off, there is no such address (ADR-6J5CE00M).
        if self.server.rooms.shortener is None:
            short_link = None
        if path != "/api/rooms" and not messages and not short_link:
            self._refuse_and_close()
            return self.send_error(404)
        try:
            data = self._read_body(LARGE_REQUEST if short_link else MAX_REQUEST)
            # Read from the network before the lock, so that a slow line holds up nobody else.
            with self.server.large_requests if len(data) > LARGE_REQUEST else contextlib.nullcontext():
                return self._posted(data, messages, short_link)
        except MessageError as error:
            return self._refuse(error)

    def _posted(self, data: bytes, messages, short_link) -> None:
        """Does what a POST with the body `data` asks for; raises MessageError."""
        body = decode(data)
        if short_link:
            room = self._room(short_link.group(1))
            link = body.get("link") if isinstance(body, dict) else None
            if not _is_own_link(link, room.id, self.headers.get("Host")):
                raise MessageError("the link to shorten is this room's own, at the address the page was opened at")
            # Asks is.gd at most once a room, with no lock that anything else waits for.
            return self._json(200, {"link": room.short_link(link)})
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

    def do_PUT(self):
        if self._refused(changes=True):
            return None
        picture = ROOM_PICTURE.match(urlsplit(self.path).path)
        if not picture:
            self._refuse_and_close()
            return self.send_error(404)
        try:
            # Read before the room is looked up, so that no answer leaves the body unread.
            data = self._read_body(MAX_PICTURE)
            self._room(picture.group(1)).put_picture(picture.group(2), data)
            return self._empty(204)
        except MessageError as error:
            return self._refuse(error)

    def _refused(self, changes: bool = False) -> bool:
        """Refuses a request for a name the server does not answer to, which is how DNS
        rebinding gets a foreign page in, and a request that changes something sent by a page
        of another origin (server spec, "Only requests meant for this server")."""
        host = self.headers.get("Host")
        if host is not None:
            name = _host_name(host)
            if name is None or not self.server.answers_to(name):
                self._refuse_and_close()
                self.send_error(
                    403, "this server does not answer to the name %r; start it with "
                    "--allow-host to add a name" % host[:100]
                )
                return True
        origin = self.headers.get("Origin")
        if changes and origin is not None and host is not None and not _same_host(origin, host):
            self._refuse_and_close()
            self.send_error(403, "a page of another origin cannot change anything here")
            return True
        return False

    def _refuse_and_close(self) -> None:
        """Reads and drops the body a refused request announced, up to MAX_SKIPPED, and closes the
        connection after the answer. Closing a socket with unread data can reset the connection,
        and the browser then sees no answer at all: a page would send its change again and again."""
        self.close_connection = True
        length = self.headers.get("Content-Length")
        if length is None or not length.isdigit() or int(length) > MAX_SKIPPED:
            return
        left = int(length)
        while left > 0:
            piece = self.rfile.read(min(left, PIECE))
            if not piece:
                return
            left -= len(piece)

    def _refuse(self, error: MessageError) -> None:
        """Answers with the error's status, its text for people and its reason for programs."""
        self._reason = error.reason
        self.send_error(error.status, str(error))

    def _picture(self, room_id: str, name: str) -> None:
        """The bytes of a picture of a room's images; they never change (room-server spec, "Room
        pictures")."""
        try:
            room = self._room(room_id)
            if not PICTURE_NAME.match(name):
                raise MessageError("a picture's name is the 64 hex digits of its SHA-256 hash")
            found = room.picture(name)
            if found is None:
                raise MessageError("no such picture", 404)
        except MessageError as error:
            return self._refuse(error)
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

    def _read_body(self, limit: int) -> bytes:
        length = self.headers.get("Content-Length")
        if length is None or not length.isdigit():
            raise MessageError("a length is needed", 411)
        if int(length) > limit:
            self._refuse_and_close()
            raise MessageError("the request is larger than %d bytes" % limit, 413, REQUEST_TOO_LARGE)
        return self.rfile.read(int(length))

    def _json(self, status: int, data) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _info(self) -> None:
        body = info_page(self.server.build, self.server.rooms, urlsplit(self.path).query)
        self.send_response(200)
        self.send_header("Content-Type", CONTENT_TYPES[".html"])
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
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
            stream = room.join(client, query.get("name", [""])[0], version, draws=query.get("draws") == ["1"], selects=query.get("selects") == ["1"])
        except MessageError as error:
            return self._refuse(error)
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
                # In pieces, which saves a copy of the whole event for each person.
                for at in range(0, len(data), PIECE):
                    self._write_piece(stream, data[at : at + PIECE].encode("utf-8"))
        except OSError:
            pass
        finally:
            room.close_stream(client, stream)

    def _write_piece(self, stream: Stream, data: bytes) -> None:
        """Writes a part of an event. Raises OSError once the connection has taken no byte for the
        timeout, so that a slow line may take as long as it needs for a board, and within a second
        after the stream ended: on Windows, `_hang_up` does not end a wait for a full connection."""
        left = memoryview(data)
        since = time.monotonic()
        self.connection.settimeout(min(HELD, self.timeout))
        while left:
            try:
                left = left[self.connection.send(left) :]
                since = time.monotonic()
            except socket.timeout:
                if stream.ended or time.monotonic() - since >= self.timeout:
                    raise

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
        reason, self._reason = getattr(self, "_reason", None), None
        if reason is not None:
            self.send_header(REFUSAL, reason)
        self.send_header("Content-Security-Policy", CONTENT_SECURITY_POLICY)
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


def _split_host(value: str) -> tuple[str, int | None] | None:
    """The name and port of a Host header, the name in lower case; None if it is malformed."""
    value = value.strip().lower()
    port = None
    if value.startswith("["):
        name, bracket, rest = value[1:].partition("]")
        if not bracket or (rest and not rest.startswith(":")):
            return None
        port_text = rest[1:] if rest else None
    else:
        name, colon, port_text = value.partition(":")
        if not colon:
            port_text = None
    if port_text is not None:
        if not port_text.isdigit() or int(port_text) > 65535:
            return None
        port = int(port_text)
    if not name:
        return None
    return name, port


def _host_name(value: str) -> str | None:
    """The name of a Host header, without port and trailing dot; None if it is malformed."""
    split = _split_host(value)
    return split[0].rstrip(".") if split else None


def _same_host(origin: str, host: str) -> bool:
    """Whether the Origin header names the same name and port as the Host header. A Host
    without port, as a proxy may send, stands for the default port of the origin's scheme."""
    try:
        parts = urlsplit(origin.strip().lower())
        origin_port = parts.port
    except ValueError:
        return False
    split = _split_host(host)
    if split is None or parts.hostname is None or parts.scheme not in DEFAULT_PORTS:
        return False
    default = DEFAULT_PORTS[parts.scheme]
    return parts.hostname.rstrip(".") == split[0].rstrip(".") and (origin_port or default) == (
        split[1] or default
    )


def _is_own_link(link, room_id: str, host: str | None) -> bool:
    """Whether `link` is the address of the room at the `host` the request came to, which a page
    cannot choose, and leads other machines there too (room-server spec, "The link a page may have
    shortened")."""
    if not isinstance(link, str) or host is None or not _same_host(link, host):
        return False
    parts = urlsplit(link)
    # Written out again and compared, so that nothing urlsplit drops or reads in another way
    # than a browser passes: a user name, a query, a line break.
    if "@" in parts.netloc or link != "%s://%s/r/%s" % (parts.scheme, parts.netloc, room_id):
        return False
    return not only_this_machine((parts.hostname or "").rstrip("."))


def is_ip_literal(name: str) -> bool:
    """Whether `name` is an IPv4 or IPv6 address, which DNS rebinding cannot use."""
    try:
        ipaddress.ip_address(name)
    except ValueError:
        return False
    return True


def _inside(path: str, root: str) -> bool:
    """Whether `path`, with symlinks resolved, lies in the folder `root`."""
    real = os.path.realpath(path)
    base = os.path.realpath(root)
    return real == base or real.startswith(base + os.sep)
