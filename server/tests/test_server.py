"""Tests for the server spec: serving, restrictions, start, addresses, stop."""

from __future__ import annotations

import http.client
import io
import ipaddress
import os
import socket
import struct
import sys
import tempfile
import threading
import unittest
from unittest import mock

from malzeit_server import cli
from malzeit_server import server as server_module
from malzeit_server.server import AppServer, local_ipv4_addresses, share_urls

SECRET = "not for the browser"


class AppFolder:
    """A temporary built app next to a secret file that must never be served."""

    def __init__(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = self.tmp.name
        self.app = os.path.join(root, "dist")
        os.makedirs(os.path.join(self.app, "assets"))
        self._write("index.html", "<!doctype html><title>malzeit</title>")
        self._write("assets/app-1a2b.js", "console.log('hi')")
        self._write("assets/app-1a2b.css", "body{}")
        with open(os.path.join(root, "secret.txt"), "w") as f:
            f.write(SECRET)
        self.secret = os.path.join(root, "secret.txt")

    def _write(self, name, text):
        with open(os.path.join(self.app, name), "w") as f:
            f.write(text)

    def cleanup(self):
        self.tmp.cleanup()


class ServingTest(unittest.TestCase):
    def setUp(self):
        self.folder = AppFolder()
        self.server = AppServer(("127.0.0.1", 0), self.folder.app, quiet=True)
        self.port = self.server.server_address[1]
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.folder.cleanup()

    def get(self, path):
        # http.client sends the path exactly as given, without normalising "..".
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            conn.request("GET", path)
            response = conn.getresponse()
            return response.status, dict(response.getheaders()), response.read().decode()
        finally:
            conn.close()

    def test_root_serves_the_app_page(self):
        status, headers, body = self.get("/")
        self.assertEqual(status, 200)
        self.assertIn("<title>malzeit</title>", body)
        self.assertTrue(headers["Content-type"].startswith("text/html"))
        self.assertEqual(headers["Cache-Control"], "no-cache")

    def test_assets_have_browser_content_types_and_long_cache(self):
        status, headers, _ = self.get("/assets/app-1a2b.js")
        self.assertEqual(status, 200)
        self.assertTrue(headers["Content-type"].startswith("text/javascript"))
        self.assertIn("immutable", headers["Cache-Control"])
        _, headers, _ = self.get("/assets/app-1a2b.css")
        self.assertTrue(headers["Content-type"].startswith("text/css"))

    def test_every_answer_carries_the_content_security_policy(self):
        # Written out rather than taken from the handler, so that a change of the policy
        # shows here as well (server spec, "The browser keeps the page to its own origin").
        policy = (
            "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; "
            "form-action 'none'"
        )
        for path in ("/", "/r/0b7e8d4c-5f6a-4b3c-9d2e-1f0a9b8c7d6e", "/assets/app-1a2b.js",
                     "/no-such-file.js", "/api/addresses"):
            with self.subTest(path=path):
                _, headers, _ = self.get(path)
                self.assertEqual(headers["Content-Security-Policy"], policy)

    def test_unknown_path_is_404(self):
        status, _, _ = self.get("/no-such-file.js")
        self.assertEqual(status, 404)

    def test_no_directory_listing(self):
        status, _, body = self.get("/assets/")
        self.assertEqual(status, 404)
        self.assertNotIn("app-1a2b.js", body)

    def test_paths_that_leave_the_app_folder_are_404(self):
        for path in ("/../secret.txt", "/%2e%2e/secret.txt", "/assets/../../secret.txt",
                     "/..%2fsecret.txt", "/%2e%2e%2fsecret.txt"):
            with self.subTest(path=path):
                status, _, body = self.get(path)
                self.assertEqual(status, 404)
                self.assertNotIn(SECRET, body)

    def test_symlink_out_of_the_app_folder_is_404(self):
        link = os.path.join(self.folder.app, "leak.txt")
        try:
            os.symlink(self.folder.secret, link)
        except (OSError, NotImplementedError):
            self.skipTest("cannot create symlinks here")
        status, _, body = self.get("/leak.txt")
        self.assertEqual(status, 404)
        self.assertNotIn(SECRET, body)


class InfoTest(unittest.TestCase):
    """The page /info (server spec, "The info page", "The build the server runs")."""

    BUILD = '{"version": "0.3.1", "commit": "f02491d", "built": "2026-12-20T21:40Z"}'

    def setUp(self):
        self.folder = AppFolder()

    def tearDown(self):
        self.folder.cleanup()

    def info(self, *options, query="", build=BUILD, rooms=0, method="GET"):
        if build is not None:
            self.folder._write("build.json", build)
        args = cli.parse_args(["--host", "127.0.0.1", "--port", "0", "--app-dir", self.folder.app, *options])
        server = cli.start(args, io.StringIO(), quiet=True)
        for _ in range(rooms):
            server.rooms.create([], 6)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            conn = http.client.HTTPConnection("127.0.0.1", server.server_address[1], timeout=5)
            conn.request(method, "/info" + query)
            response = conn.getresponse()
            body = response.read().decode()
            conn.close()
            self.assertEqual(response.status, 200)
            self.assertTrue(response.getheader("Content-Type").startswith("text/html"))
            self.assertIn("default-src 'self'", response.getheader("Content-Security-Policy"))
            return body
        finally:
            server.shutdown()
            server.server_close()

    def test_shows_the_build_the_settings_and_the_limits(self):
        body = self.info("--max-rooms", "7", "--empty-room-hours", "2.5", "--max-objects", "1234", "--max-patches", "500")
        for text in ("v0.3.1", "f02491d", "2026-12-20 21:40 UTC", ">7<", ">2.5<", ">1,234<", ">500<",
                     ">20 MB<", ">100 MB<", ">8 MB<", "4 MB, 16 million pixels"):
            self.assertIn(text, body)
        self.assertNotIn("Your tab", body)

    def test_head_has_no_body(self):
        self.assertEqual(self.info(method="HEAD"), "")

    def test_keeps_host_names_address_and_rooms_in_use_out(self):
        options = ("--allow-host", "malzeit.example.com")
        body = self.info(*options, rooms=3)
        self.assertNotIn("malzeit.example.com", body)
        self.assertNotIn("127.0.0.1", body)
        self.assertEqual(body, self.info(*options))

    def test_no_record_or_a_broken_one_is_unknown(self):
        for build in (None, "", "[]", "not json", '{"version": 3, "commit": "<b>", "built": "yesterday"}'):
            with self.subTest(build=build):
                body = self.info(build=build)
                self.assertEqual(body.count("unknown"), 3)

    def test_a_tab_of_another_build_is_shown_beside_the_servers(self):
        body = self.info(query="?version=0.3.0&commit=aaaaaaa&built=2026-12-19T08%3A00Z")
        for text in ("Your tab", "v0.3.0", "aaaaaaa", "2026-12-19 08:00 UTC", "v0.3.1", "Reload"):
            self.assertIn(text, body)

    def test_a_tab_of_the_same_build_shows_it_once(self):
        body = self.info(query="?version=0.3.1&commit=f02491d&built=2026-12-20T21%3A40Z")
        self.assertNotIn("Your tab", body)
        self.assertEqual(body.count("v0.3.1"), 1)

    def test_the_address_cannot_put_anything_else_on_the_page(self):
        body = self.info(query="?version=%3Cscript%3E&commit=%22%3E%3Cimg%3E&built=now")
        self.assertNotIn("<script", body)
        self.assertNotIn("<img", body)
        self.assertNotIn("Your tab", body)


class StartTest(unittest.TestCase):
    def setUp(self):
        self.folder = AppFolder()

    def tearDown(self):
        self.folder.cleanup()

    def test_defaults_listen_on_all_interfaces_port_8080(self):
        args = cli.parse_args([])
        self.assertEqual(args.host, "0.0.0.0")
        self.assertEqual(args.port, 8080)

    def test_port_option(self):
        self.assertEqual(cli.parse_args(["--port", "9000"]).port, 9000)

    def test_room_options_reach_the_rooms(self):
        args = cli.parse_args(["--host", "127.0.0.1", "--port", "0", "--app-dir", self.folder.app])
        self.assertEqual((args.empty_room_hours, args.max_rooms), (24, 100))
        server = cli.start(args, io.StringIO(), quiet=True)
        try:
            self.assertEqual((server.rooms.expiry, server.rooms.max_rooms), (24 * 3600, 100))
            self.assertEqual((server.rooms.max_objects, server.rooms.max_patches), (20_000, 40_000))
        finally:
            server.server_close()
        args = cli.parse_args(
            ["--host", "127.0.0.1", "--port", "0", "--app-dir", self.folder.app, "--empty-room-hours", "0.5", "--max-rooms", "3"]
            + ["--max-objects", "500", "--max-patches", "9007199254740991"]
        )
        server = cli.start(args, io.StringIO(), quiet=True)
        try:
            self.assertEqual((server.rooms.expiry, server.rooms.max_rooms), (1800, 3))
            self.assertEqual((server.rooms.max_objects, server.rooms.max_patches), (500, 9007199254740991))
        finally:
            server.server_close()

    def test_room_options_are_checked(self):
        for option, values in (("--empty-room-hours", ["0", "-1", "soon", "inf", "nan"]), ("--max-rooms", ["0", "-5", "1.5", "many"])) + tuple(
            (option, ["0", "-5", "1.5", "many", "", "9007199254740992", "1e6"]) for option in ("--max-objects", "--max-patches")
        ):
            for value in values:
                with self.subTest(option=option, value=value):
                    error = io.StringIO()
                    with mock.patch("sys.stderr", error), self.assertRaises(SystemExit) as stopped:
                        cli.parse_args([option, value])
                    self.assertEqual(stopped.exception.code, 2)
                    self.assertIn(option, error.getvalue())
                    self.assertNotIn("Traceback", error.getvalue())

    def test_help_says_which_room_gives_way(self):
        out = io.StringIO()
        with mock.patch("sys.stdout", out), self.assertRaises(SystemExit):
            cli.parse_args(["--help"])
        words = " ".join(out.getvalue().split())
        self.assertIn("first the oldest that nobody ever joined", words)
        self.assertIn("then the one that has been empty longest", words)

    def test_start_prints_where_to_open_it(self):
        out = io.StringIO()
        args = cli.parse_args(["--host", "127.0.0.1", "--port", "0", "--app-dir", self.folder.app])
        server = cli.start(args, out, quiet=True)
        try:
            port = server.server_address[1]
            self.assertIn("http://localhost:%d/" % port, out.getvalue())
            self.assertIn("Ctrl+C", out.getvalue())
            self.assertNotIn("Anyone on this network", out.getvalue())
        finally:
            server.server_close()

    def test_start_on_all_interfaces_says_the_network_can_open_it(self):
        out = io.StringIO()
        args = cli.parse_args(["--port", "0", "--app-dir", self.folder.app])
        server = cli.start(args, out, quiet=True)
        try:
            self.assertIn(
                "Anyone on this network can open malzeit, but a room only with its link. "
                "--host 127.0.0.1 keeps it to this machine.\n",
                out.getvalue(),
            )
        finally:
            server.server_close()

    def test_loopback_hosts_add_no_network_notice(self):
        for host in ("127.0.0.1", "localhost", "::1", "127.0.0.2"):
            with self.subTest(host=host):
                self.assertTrue(cli.is_loopback(host))
        for host in ("0.0.0.0", "", "::", "192.168.1.20", "malzeit.example.com"):
            with self.subTest(host=host):
                self.assertFalse(cli.is_loopback(host))

    def test_port_in_use_explains_and_fails(self):
        with socket.socket() as taken:
            taken.bind(("127.0.0.1", 0))
            taken.listen()
            port = taken.getsockname()[1]
            out = io.StringIO()
            code = cli.main(
                ["--host", "127.0.0.1", "--port", str(port), "--app-dir", self.folder.app], out
            )
        self.assertEqual(code, 1)
        self.assertIn("Port %d is already in use" % port, out.getvalue())
        self.assertIn("--port", out.getvalue())
        self.assertNotIn("Traceback", out.getvalue())

    def test_missing_build_names_the_build_command(self):
        out = io.StringIO()
        missing = os.path.join(self.folder.tmp.name, "no-dist")
        code = cli.main(["--app-dir", missing, "--port", "0"], out)
        self.assertEqual(code, 1)
        self.assertIn("npm run build", out.getvalue())

    def test_ctrl_c_stops_cleanly(self):
        out = io.StringIO()
        with mock.patch.object(AppServer, "serve_forever", side_effect=KeyboardInterrupt):
            code = cli.main(["--host", "127.0.0.1", "--port", "0", "--app-dir", self.folder.app], out)
        self.assertEqual(code, 0)
        self.assertIn("malzeit stopped.", out.getvalue())
        self.assertNotIn("Traceback", out.getvalue())


class AddressTest(unittest.TestCase):
    def test_local_addresses_are_ipv4_without_loopback(self):
        for address in local_ipv4_addresses():
            parsed = ipaddress.IPv4Address(address)
            self.assertFalse(parsed.is_loopback)

    def test_each_interface_that_is_connected_gives_its_address(self):
        up, loopback, running = 0x1, 0x8, 0x40
        interfaces = {
            "lo": (up | loopback | running, "10.255.255.254"),
            "docker0": (up | running, "172.17.0.1"),
            "docker1": (up, "172.18.0.1"),
            "eth0": (up | running, "192.168.1.20"),
            "eth1": (0, "192.168.2.20"),
            "tun0": (up | running, "10.8.0.5"),
            "wlan0": (up | running, None),
        }
        # The numbers of Linux and macOS, from sockios.h of each.
        for system, ask_flags, ask_address in (("linux", 0x8913, 0x8915), ("darwin", 0xC0206911, 0xC0206921)):

            def ioctl(_, number, request, ask_flags=ask_flags, ask_address=ask_address):
                flags, address = interfaces[request[:16].rstrip(b"\0").decode()]
                if number == ask_flags:
                    return request[:16] + struct.pack("H22x", flags)
                self.assertEqual(number, ask_address)
                if address is None:
                    raise OSError("no address")
                return request[:16] + struct.pack("4x4s16x", socket.inet_aton(address))

            requests = {sys.platform: server_module.INTERFACE_REQUESTS[system]}
            with self.subTest(system=system), mock.patch.object(server_module, "fcntl", mock.Mock(ioctl=ioctl)), \
                    mock.patch.object(server_module, "INTERFACE_REQUESTS", requests), \
                    mock.patch.object(socket, "if_nameindex", lambda: list(enumerate(interfaces)), create=True), \
                    mock.patch.object(server_module, "_default_route_address", return_value=["192.168.1.20"]):
                self.assertEqual(local_ipv4_addresses(), ["192.168.1.20", "172.17.0.1", "10.8.0.5"])

    @unittest.skipUnless(sys.platform in server_module.INTERFACE_REQUESTS, "only Linux and macOS tell their interfaces")
    def test_this_machine_tells_its_interfaces(self):
        found = server_module._interface_addresses()
        if server_module._default_route_address():
            self.assertTrue(found)
        for address in found:
            # Only an address of this machine can be bound.
            with self.subTest(address=address), socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
                probe.bind((address, 0))

    def test_without_the_interfaces_the_machine_name_gives_the_addresses(self):
        named = [(socket.AF_INET, 0, 0, "", (a, 0)) for a in ("192.168.1.20", "127.0.1.1", "10.8.0.5", "10.8.0.5")]
        refused = mock.Mock(ioctl=mock.Mock(side_effect=OSError("not here")))
        for case, fcntl in (("Windows", None), ("a system that refuses", refused)):
            with self.subTest(case=case), mock.patch.object(server_module, "fcntl", fcntl), \
                    mock.patch.object(socket, "getaddrinfo", return_value=named), \
                    mock.patch.object(server_module, "_default_route_address", return_value=["192.168.1.20"]):
                self.assertEqual(local_ipv4_addresses(), ["192.168.1.20", "10.8.0.5"])

    def test_the_default_route_comes_first_at_start_and_in_the_share_dialog(self):
        folder = AppFolder()
        self.addCleanup(folder.cleanup)
        out = io.StringIO()
        with mock.patch.object(server_module, "_interface_addresses", return_value=["172.17.0.1", "10.8.0.5", "192.168.1.20"]), \
                mock.patch.object(server_module, "_default_route_address", return_value=["192.168.1.20"]):
            server = cli.start(cli.parse_args(["--port", "0", "--app-dir", folder.app]), out, quiet=True)
            self.addCleanup(server.server_close)
            links = ["http://%s:%d/" % (a, server.server_address[1]) for a in ("192.168.1.20", "172.17.0.1", "10.8.0.5")]
            self.assertIn("Colleagues can open:\n  %s\n" % "\n  ".join(links), out.getvalue())
            self.assertEqual(server.colleague_urls(), links)

    def test_all_interfaces_lists_localhost_and_each_address(self):
        here, shared = share_urls("0.0.0.0", 8080, ["192.168.1.20"])
        self.assertEqual(here, ["http://localhost:8080/"])
        self.assertEqual(shared, ["http://192.168.1.20:8080/"])

    def test_loopback_has_nothing_to_share(self):
        here, shared = share_urls("127.0.0.1", 8080, ["192.168.1.20"])
        self.assertEqual(here, ["http://localhost:8080/"])
        self.assertEqual(shared, [])


if __name__ == "__main__":
    unittest.main()
