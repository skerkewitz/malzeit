"""Tests for the server spec: "Only requests meant for this server" and "A connection that
stalls is closed"."""

from __future__ import annotations

import http.client
import json
import select
import socket
import threading
import time
import unittest
from unittest import mock

from malzeit_server import cli
from malzeit_server.handler import AppHandler, _same_host, _split_host
from malzeit_server.rooms import Rooms
from malzeit_server.server import AppServer, machine_names
from tests.test_rooms import V, Events
from tests.test_server import AppFolder

NEW_ROOM = json.dumps({"objects": [], "version": V}).encode()


class Serving(unittest.TestCase):
    """A server on a free port of 127.0.0.1, with `allowed_hosts` and `keepalive` of the
    test class."""

    allowed_hosts: tuple[str, ...] = ()
    keepalive = 15.0

    def setUp(self):
        self.folder = AppFolder()
        self.server = AppServer(
            ("127.0.0.1", 0),
            self.folder.app,
            quiet=True,
            rooms=Rooms(keepalive=self.keepalive),
            allowed_hosts=list(self.allowed_hosts),
        )
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.folder.cleanup()

    def request(self, method, path, headers, body=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            # skip_host: the test sends its own Host header, or none.
            conn.putrequest(method, path, skip_host=True, skip_accept_encoding=True)
            for name, value in headers.items():
                conn.putheader(name, value)
            if body is not None:
                conn.putheader("Content-Length", str(len(body)))
            conn.endheaders(body)
            response = conn.getresponse()
            return response.status, response.read().decode()
        finally:
            conn.close()

    def create_room(self, headers):
        """POST /api/rooms as a page sends it with sendBeacon's content type, text/plain."""
        return self.request("POST", "/api/rooms", {"Content-Type": "text/plain", **headers}, NEW_ROOM)


class UnreadBodyTest(Serving):
    """An answer sent before the body is read makes Windows reset the connection, and the
    client may never see it. So the server reads the body first, on every system."""

    def answer(self, method, path):
        """What the server sends for a request, checked to come only after the whole body."""
        with socket.create_connection(("127.0.0.1", self.port), timeout=5) as conn:
            head = "%s %s HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: 2\r\n\r\n{"
            conn.sendall((head % (method, path)).encode())
            early, _, _ = select.select([conn], [], [], 0.3)
            self.assertEqual(early, [], "answered before the body was read")
            conn.sendall(b"}")
            return conn.recv(4096).split(b"\r\n")[0].decode()

    def test_an_unknown_address_is_answered_after_the_body(self):
        room = self.server.rooms.create([], V)
        for method, path in (
            ("POST", "/api/nothing"),
            ("POST", "/api/rooms/%s/short-link" % room.id),
            ("PUT", "/api/nothing"),
        ):
            with self.subTest(method=method, path=path):
                self.assertIn(" 404 ", self.answer(method, path))

    def test_a_picture_for_an_unknown_room_is_answered_after_the_body(self):
        path = "/api/rooms/00000000-0000-4000-8000-000000000000/pictures/%s" % ("0" * 64)
        self.assertIn(" 404 ", self.answer("PUT", path))


class HostTest(Serving):
    allowed_hosts = ("Malzeit.Example.com",)

    def here(self, name):
        return "%s:%d" % (name, self.port)

    def test_ip_addresses_and_localhost_are_answered(self):
        for host in ("127.0.0.1", "192.168.1.20", "[::1]", "localhost", "LocalHost.", "app.localhost"):
            with self.subTest(host=host):
                self.assertEqual(self.request("GET", "/", {"Host": self.here(host)})[0], 200)
        self.assertEqual(self.request("GET", "/", {"Host": "127.0.0.1"})[0], 200)

    def test_the_machines_name_is_answered(self):
        for name in machine_names():
            with self.subTest(name=name):
                self.assertEqual(self.request("GET", "/", {"Host": self.here(name)})[0], 200)

    def test_a_name_given_on_the_command_line_is_answered(self):
        self.assertEqual(self.request("GET", "/", {"Host": "malzeit.example.com"})[0], 200)
        self.assertEqual(self.request("GET", "/api/addresses", {"Host": "MALZEIT.example.com:443"})[0], 200)

    def test_another_name_is_refused(self):
        # DNS rebinding: a page of rebind.example has its name point at this machine.
        for path in ("/", "/api/addresses", "/r/00000000-0000-4000-8000-000000000000"):
            with self.subTest(path=path):
                status, text = self.request("GET", path, {"Host": self.here("rebind.example")})
                self.assertEqual(status, 403)
                self.assertIn("--allow-host", text)
        self.assertEqual(self.request("HEAD", "/", {"Host": "rebind.example"})[0], 403)
        status, _ = self.create_room({"Host": "rebind.example", "Origin": "http://rebind.example"})
        self.assertEqual(status, 403)
        self.assertEqual(len(self.server.rooms), 0)

    def test_a_malformed_host_is_refused(self):
        for host in ("", "localhost:port", "[::1", "localhost:99999", "::1"):
            with self.subTest(host=host):
                self.assertEqual(self.request("GET", "/", {"Host": host})[0], 403)

    def test_a_request_without_host_is_answered(self):
        # No page in a browser sends one without a Host; a script may.
        self.assertEqual(self.request("GET", "/", {})[0], 200)


class OriginTest(Serving):
    allowed_hosts = ("malzeit.example.com",)

    def test_a_page_of_this_server_creates_a_room(self):
        status, text = self.create_room({"Host": "127.0.0.1:%d" % self.port, "Origin": "http://127.0.0.1:%d" % self.port})
        self.assertEqual(status, 201)
        self.assertIn("id", json.loads(text))

    def test_a_page_behind_a_proxy_creates_a_room(self):
        status, _ = self.create_room({"Host": "malzeit.example.com", "Origin": "https://malzeit.example.com"})
        self.assertEqual(status, 201)

    def test_a_request_without_origin_creates_a_room(self):
        # Only a page sends an Origin; a script that can reach the server needs no page.
        self.assertEqual(self.create_room({"Host": "127.0.0.1:%d" % self.port})[0], 201)

    def test_a_page_of_another_origin_is_refused(self):
        here = "127.0.0.1:%d" % self.port
        for origin in (
            "http://evil.example",
            "http://127.0.0.1:%d" % (self.port + 1),
            "https://127.0.0.1:%d" % (self.port + 1),
            "null",
            "file://",
        ):
            with self.subTest(origin=origin):
                status, text = self.create_room({"Host": here, "Origin": origin})
                self.assertEqual(status, 403)
                self.assertIn("another origin", text)
        self.assertEqual(len(self.server.rooms), 0)

    def test_a_page_of_another_origin_cannot_post_messages_or_pictures(self):
        here = "127.0.0.1:%d" % self.port
        room = json.loads(self.create_room({"Host": here})[1])["id"]
        foreign = {"Host": here, "Origin": "http://evil.example", "Content-Type": "text/plain"}
        body = json.dumps({"client": "c", "version": V, "messages": []}).encode()
        self.assertEqual(self.request("POST", "/api/rooms/%s/messages" % room, foreign, body)[0], 403)
        self.assertEqual(self.request("PUT", "/api/rooms/%s/pictures/%s" % (room, "0" * 64), foreign, b"x")[0], 403)

    def test_a_page_of_another_origin_may_still_load_the_app(self):
        # A link to the app or an image on another page sends an Origin with some GETs.
        status, _ = self.request("GET", "/", {"Host": "127.0.0.1:%d" % self.port, "Origin": "http://evil.example"})
        self.assertEqual(status, 200)


class SameHostTest(unittest.TestCase):
    def test_split_host(self):
        self.assertEqual(_split_host("LocalHost:8080"), ("localhost", 8080))
        self.assertEqual(_split_host("[::1]:80"), ("::1", 80))
        self.assertEqual(_split_host("[::1]"), ("::1", None))
        self.assertEqual(_split_host("example.com"), ("example.com", None))
        self.assertIsNone(_split_host("[::1]x"))
        self.assertIsNone(_split_host(":80"))

    def test_same_host(self):
        self.assertTrue(_same_host("http://localhost:8080", "localhost:8080"))
        self.assertTrue(_same_host("http://[::1]:8080", "[::1]:8080"))
        self.assertTrue(_same_host("https://m.example", "m.example"))
        self.assertTrue(_same_host("https://m.example", "m.example:443"))
        self.assertTrue(_same_host("http://m.example", "m.example"))
        self.assertFalse(_same_host("http://m.example", "m.example:8080"))
        self.assertFalse(_same_host("http://localhost:3000", "localhost:8080"))
        self.assertFalse(_same_host("http://localhost:99999", "localhost:8080"))
        self.assertFalse(_same_host("ftp://localhost:8080", "localhost:8080"))


class AllowHostOptionTest(unittest.TestCase):
    def test_the_option_may_be_given_more_than_once(self):
        args = cli.parse_args(["--allow-host", "a.example", "--allow-host", "b.example"])
        self.assertEqual(args.allow_host, ["a.example", "b.example"])
        self.assertEqual(cli.parse_args([]).allow_host, [])

    def test_the_option_reaches_the_server(self):
        folder = AppFolder()
        self.addCleanup(folder.cleanup)
        args = cli.parse_args(["--host", "127.0.0.1", "--port", "0", "--app-dir", folder.app, "--allow-host", "Board.Example."])
        server = cli.start(args, mock.Mock(), quiet=True)
        self.addCleanup(server.server_close)
        self.assertTrue(server.answers_to("board.example"))
        self.assertFalse(server.answers_to("other.example"))


@mock.patch.object(AppHandler, "timeout", 0.3)
class TimeoutTest(Serving):
    keepalive = 0.1

    def connect(self):
        sock = socket.create_connection(("127.0.0.1", self.port), timeout=5)
        self.addCleanup(sock.close)
        return sock

    def assert_closed_soon(self, sock):
        """The server closes the connection within a few timeouts, and answers no more."""
        start = time.monotonic()
        received = b""
        while True:
            chunk = sock.recv(65536)
            if not chunk:
                break
            received += chunk
        self.assertLess(time.monotonic() - start, 3)
        return received

    def test_half_a_request_is_closed(self):
        sock = self.connect()
        sock.sendall(b"GET / HTTP/1.1\r\nHost: 127.0.0.1\r\n")
        self.assertEqual(self.assert_closed_soon(sock), b"")
        # The server goes on.
        self.assertEqual(self.request("GET", "/", {"Host": "127.0.0.1"})[0], 200)

    def test_a_body_shorter_than_its_length_is_closed(self):
        sock = self.connect()
        sock.sendall(b"POST /api/rooms HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: 1000\r\n\r\n{\"objects\"")
        self.assertEqual(self.assert_closed_soon(sock), b"")
        self.assertEqual(len(self.server.rooms), 0)

    def test_an_idle_connection_between_requests_is_closed(self):
        sock = self.connect()
        sock.sendall(b"GET / HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n")
        self.assertIn(b"200 OK", self.assert_closed_soon(sock))

    def test_an_event_stream_outlives_the_timeout(self):
        room = json.loads(self.create_room({"Host": "127.0.0.1"})[1])["id"]
        stream = Events(self.port, "/api/rooms/%s/events?client=anna&name=Anna&version=%d" % (room, V))
        self.addCleanup(stream.close)
        stream.next("welcome")
        # The stream only writes, a keep-alive comment every 0.1 s, so the 0.3 s timeout on
        # the socket never ends it.
        time.sleep(1.2)
        self.assertGreater(stream.comments, 5)
        self.assertEqual(list(self.server.rooms.get(room).people), ["anna"])
