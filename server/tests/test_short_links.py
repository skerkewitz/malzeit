"""Tests for the short links: "The options for short links" of the server spec, and "The short
link of a room", "When is.gd gives no short link" and "The link a page may have shortened" of
the room-server spec. is.gd is never asked: a server of the test on 127.0.0.1 stands in for
it."""

from __future__ import annotations

import io
import json
import os
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest import mock
from urllib.parse import parse_qs, urlsplit

from malzeit_server import cli
from malzeit_server.rooms import SHORT_LINK_RETRY, Rooms
from malzeit_server.shortlink import Shortener, only_this_machine
from tests.test_requests import Serving
from tests.test_rooms import V, Clock, Events
from tests.test_server import AppFolder

SHORT = "https://is.gd/x0wJWF"
NAME = "board.example"


class FakeService:
    """Stands in for is.gd: records what it is asked and answers `status`, `headers`, `body`."""

    def __init__(self):
        self.asked = []
        self.agents = []
        self.status = 200
        self.headers = {}
        self.body = SHORT
        # An answer waits for this, so that a test can hold it back.
        self.go = threading.Event()
        self.go.set()
        fake = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                fake.asked.append(self.path)
                fake.agents.append(self.headers["User-Agent"])
                fake.go.wait(5)
                body = fake.body.encode()
                try:
                    self.send_response(fake.status)
                    for name, value in fake.headers.items():
                        self.send_header(name, value)
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                except OSError:
                    pass  # the server under test stopped waiting

            def log_message(self, format, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.address = "http://127.0.0.1:%d/create.php" % self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, args=(0.02,), daemon=True).start()

    def links(self):
        """The links it was asked to shorten."""
        return [parse_qs(urlsplit(path).query)["url"][0] for path in self.asked]

    def close(self):
        self.go.set()
        self.server.shutdown()
        self.server.server_close()


class WithService(unittest.TestCase):
    def setUp(self):
        super().setUp()
        # A proxy of the machine that runs the tests must not see their requests.
        environment = mock.patch.dict(os.environ, {"no_proxy": "*"})
        environment.start()
        self.addCleanup(environment.stop)
        self.service = FakeService()
        self.addCleanup(self.service.close)
        self.shortener = Shortener(self.service.address, timeout=0.5)


class ShortenerTest(WithService):
    def test_asks_for_the_link_and_takes_the_short_one(self):
        link = "https://%s/r/abc?x=1&y=2" % NAME
        self.assertEqual(self.shortener(link), SHORT)
        query = parse_qs(urlsplit(self.service.asked[0]).query)
        self.assertEqual(query, {"format": ["simple"], "url": [link]})
        self.assertEqual(self.service.agents, ["malzeit"])

    def test_a_line_break_after_the_link_is_fine(self):
        self.service.body = SHORT + "\n"
        self.assertEqual(self.shortener("x"), SHORT)

    def test_anything_but_a_short_link_is_none(self):
        for body in ("", "Error: Please enter a valid URL to shorten", "http://is.gd/abc", "https://is.gd/",
                     "https://is.gd.evil.example/abc", "https://evil.example/abc", "https://is.gd/abc/../x",
                     "https://is.gd/abc?x", "https://is.gd/abc\nhttps://is.gd/def", "<a>", "https://is.gd/ä",
                     "https://is.gd/" + "a" * 5000):
            with self.subTest(body=body[:50]):
                self.service.body = body
                self.assertIsNone(self.shortener("x"))

    def test_an_error_is_none_whatever_it_says(self):
        for status in (201, 400, 404, 500, 502, 503):
            with self.subTest(status=status):
                self.service.status = status
                self.assertIsNone(self.shortener("x"))

    def test_a_redirect_is_not_followed(self):
        other = FakeService()
        self.addCleanup(other.close)
        self.service.headers = {"Location": other.address}
        for status in (301, 302, 303, 307, 308):
            with self.subTest(status=status):
                self.service.status = status
                self.assertIsNone(self.shortener("x"))
        self.assertEqual(other.asked, [])

    def test_no_answer_in_time_is_none(self):
        self.service.go.clear()
        start = time.monotonic()
        self.assertIsNone(self.shortener("x"))
        self.assertLess(time.monotonic() - start, 3)

    def test_nobody_listening_is_none(self):
        self.service.close()
        self.assertIsNone(self.shortener("x"))

    def test_the_server_asks_is_gd(self):
        self.assertEqual(Shortener().service, "https://is.gd/create.php")
        self.assertLessEqual(Shortener().timeout, 10)


class RoomTest(unittest.TestCase):
    """The room keeps its short link, on a clock the test moves."""

    def setUp(self):
        self.clock = Clock()
        self.answers = []
        self.asked = []
        self.rooms = Rooms(clock=self.clock, shortener=self.shorten)

    def shorten(self, link):
        self.asked.append(link)
        return self.answers.pop(0)

    def test_one_link_for_each_room(self):
        self.answers = [SHORT, SHORT + "2"]
        first, second = self.rooms.create([], V), self.rooms.create([], V)
        self.assertEqual([first.short_link("a"), first.short_link("b")], [SHORT, SHORT])
        self.clock.forward(2 * SHORT_LINK_RETRY)
        self.assertEqual(first.short_link("a"), SHORT)
        self.assertEqual(second.short_link("c"), SHORT + "2")
        self.assertEqual(self.asked, ["a", "c"])

    def test_after_a_failure_the_room_waits_a_minute(self):
        self.answers = [None, SHORT]
        room = self.rooms.create([], V)
        self.assertIsNone(room.short_link("a"))
        self.clock.forward(SHORT_LINK_RETRY - 1)
        self.assertIsNone(room.short_link("a"))
        self.assertEqual(self.asked, ["a"])
        self.clock.forward(1)
        self.assertEqual(room.short_link("a"), SHORT)


class RequestTest(WithService, Serving):
    allowed_hosts = (NAME,)

    def setUp(self):
        super().setUp()
        self.server.rooms.shortener = self.shortener
        self.room = self.server.rooms.create([], V)
        self.link = "https://%s/r/%s" % (NAME, self.room.id)

    def ask(self, link, host=NAME, room=None, **headers):
        body = json.dumps({"link": link}).encode()
        path = "/api/rooms/%s/short-link" % (room or self.room.id)
        return self.request("POST", path, {"Host": host, **headers}, body)

    def test_a_page_gets_the_short_link(self):
        status, body = self.ask(self.link, Origin="https://" + NAME)
        self.assertEqual((status, json.loads(body)), (200, {"link": SHORT}))
        self.assertEqual(self.service.links(), [self.link])

    def test_an_address_with_a_port_is_shortened_too(self):
        link = "http://192.168.1.20:8080/r/" + self.room.id
        self.assertEqual(self.ask(link, "192.168.1.20:8080")[0], 200)
        self.assertEqual(self.service.links(), [link])

    def test_two_people_asking_at_once_get_one_link(self):
        self.room.shortener = Shortener(self.service.address, timeout=5)
        self.service.go.clear()
        answers = []
        people = [threading.Thread(target=lambda: answers.append(self.ask(self.link))) for _ in range(4)]
        for person in people:
            person.start()
        time.sleep(0.1)
        self.service.go.set()
        for person in people:
            person.join()
        self.assertEqual([(status, json.loads(body)) for status, body in answers], [(200, {"link": SHORT})] * 4)
        self.assertEqual(len(self.service.asked), 1)

    def test_no_answer_is_no_link_and_the_room_goes_on(self):
        self.service.go.clear()
        self.room.shortener = Shortener(self.service.address, timeout=2)
        path = "/api/rooms/%s/events?client=%s&name=%s&version=%d"
        anna = Events(self.port, path % (self.room.id, "anna", "Anna", V))
        self.addCleanup(anna.close)
        anna.next("welcome")
        answers = []
        asking = threading.Thread(target=lambda: answers.append(self.ask(self.link)))
        asking.start()
        while not self.service.asked:
            time.sleep(0.01)
        # Someone joins and another room is made while is.gd is silent.
        stefan = Events(self.port, path % (self.room.id, "stefan", "Stefan", V))
        self.addCleanup(stefan.close)
        self.assertEqual(anna.next("joined")["client"], "stefan")
        self.assertEqual(self.create_room({"Host": NAME})[0], 201)
        self.assertEqual(answers, [])
        asking.join()
        self.assertEqual([(status, json.loads(body)) for status, body in answers], [(200, {"link": None})])

    def test_a_refusal_is_no_link(self):
        self.service.status = 502
        status, body = self.ask(self.link)
        self.assertEqual((status, json.loads(body)), (200, {"link": None}))

    def test_only_the_rooms_own_link_is_shortened(self):
        other = self.server.rooms.create([], V)
        room = self.room.id
        for link in (
            "https://evil.example/r/" + room,
            "https://%s.evil.example/r/%s" % (NAME, room),
            "https://%s@evil.example/r/%s" % (NAME, room),
            "https://me@%s/r/%s" % (NAME, room),
            "https://evil.example\\@%s/r/%s" % (NAME, room),
            "https://%s:8443/r/%s" % (NAME, room),
            "https://192.168.1.20/r/" + room,
            "ftp://%s/r/%s" % (NAME, room),
            "//%s/r/%s" % (NAME, room),
            "/r/" + room,
            "https://%s/r/%s" % (NAME, other.id),
            "https://%s/" % NAME,
            "https://%s/r/%s/" % (NAME, room),
            "https://%s/x/../r/%s" % (NAME, room),
            self.link + "?x",
            self.link + "?",
            self.link + "#x",
            self.link + "\n",
            " " + self.link,
            "https://[/r/" + room,
            "", None, 7, [self.link],
        ):
            with self.subTest(link=link):
                self.assertEqual(self.ask(link)[0], 400)
        self.assertEqual(self.service.asked, [])

    def test_a_link_to_the_machine_itself_is_refused(self):
        for host in ("localhost:8080", "app.localhost", "127.0.0.1:8080", "[::1]:8080", "0.0.0.0:8080", "localhost."):
            with self.subTest(host=host):
                self.assertEqual(self.ask("http://%s/r/%s" % (host, self.room.id), host)[0], 400)
        self.assertEqual(self.service.asked, [])

    def test_a_host_the_server_does_not_answer_to_and_a_foreign_page_are_refused(self):
        self.assertEqual(self.ask("https://evil.example/r/" + self.room.id, "evil.example")[0], 403)
        self.assertEqual(self.ask(self.link, Origin="https://evil.example")[0], 403)
        self.assertEqual(self.service.asked, [])

    def test_a_body_that_is_no_object_is_refused(self):
        path = "/api/rooms/%s/short-link" % self.room.id
        for body in (b"", b"[]", b'"x"', b"{"):
            self.assertEqual(self.request("POST", path, {"Host": NAME}, body)[0], 400)

    def test_an_unknown_room_is_404(self):
        room = "00000000-0000-4000-8000-000000000000"
        self.assertEqual(self.ask("https://%s/r/%s" % (NAME, room), room=room)[0], 404)
        self.assertEqual(self.service.asked, [])

    def test_the_welcome_says_that_they_are_on(self):
        self.assertIs(self.welcome()["shortLinks"], True)

    def test_off_answers_404_and_the_welcome_is_as_before(self):
        self.server.rooms.shortener = None
        self.room = self.server.rooms.create([], V)
        self.assertEqual(self.ask("https://%s/r/%s" % (NAME, self.room.id))[0], 404)
        self.assertNotIn("shortLinks", self.welcome())
        self.assertIsNone(self.room.short_link("x"))
        self.assertEqual(self.service.asked, [])

    def welcome(self):
        stream = self.room.join("anna", "Anna", V)
        return json.loads(stream.get(timeout=1).partition("data: ")[2])


class OptionsTest(unittest.TestCase):
    def setUp(self):
        self.folder = AppFolder()
        self.addCleanup(self.folder.cleanup)

    def start(self, *options):
        args = cli.parse_args(["--host", "127.0.0.1", "--port", "0", "--app-dir", self.folder.app, *options])
        out = io.StringIO()
        server = cli.start(args, out, quiet=True)
        self.addCleanup(server.server_close)
        return server, out.getvalue()

    def test_off_without_both_options(self):
        for options in ((), ("--unsafe",)):
            with self.subTest(options=options):
                server, printed = self.start(*options)
                self.assertIsNone(server.rooms.shortener)
                self.assertNotIn("is.gd", printed)

    def test_on_with_both_and_the_server_says_so(self):
        server, printed = self.start("--allow-short-links", "--unsafe")
        self.assertIsInstance(server.rooms.shortener, Shortener)
        self.assertIn("is.gd", printed)

    def test_short_links_without_unsafe_do_not_start(self):
        out = io.StringIO()
        with mock.patch.object(cli, "AppServer") as server:
            code = cli.main(["--port", "0", "--app-dir", self.folder.app, "--allow-short-links"], out)
        self.assertEqual(code, 1)
        server.assert_not_called()
        for text in ("--unsafe", "is.gd", "guessed"):
            self.assertIn(text, out.getvalue())
        self.assertNotIn("Traceback", out.getvalue())


class OnlyThisMachineTest(unittest.TestCase):
    def test_names_and_addresses(self):
        for name in ("localhost", "app.localhost", "127.0.0.1", "127.1.2.3", "::1", "0.0.0.0"):
            self.assertTrue(only_this_machine(name), name)
        for name in ("192.168.1.20", "127.0.0.1.example", "localhost.example", NAME, "2001:db8::1"):
            self.assertFalse(only_this_machine(name), name)
