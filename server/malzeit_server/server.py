"""The HTTP server and the addresses it can be reached at."""

from __future__ import annotations

import functools
import os
import socket
import socketserver
import threading
import time
from http.server import ThreadingHTTPServer

from malzeit_server.handler import AppHandler, is_ip_literal
from malzeit_server.info import read_build
from malzeit_server.rooms import Rooms

ALL_INTERFACES = "0.0.0.0"
SWEEP_INTERVAL = 60.0
"""Seconds between two removals of the rooms that have expired."""


class AppServer(ThreadingHTTPServer):
    """Serves the app folder with one thread per connection."""

    daemon_threads = True
    # On Windows SO_REUSEADDR lets a second process bind a port that is in use, without an
    # error. Elsewhere it only lets a restart bind while old connections time out.
    allow_reuse_address = os.name != "nt"

    def __init__(
        self,
        address: tuple[str, int],
        app_dir: str,
        quiet: bool = False,
        rooms: Rooms | None = None,
        sweep_interval: float = SWEEP_INTERVAL,
        allowed_hosts: list[str] | None = None,
    ):
        self.quiet = quiet
        self.host_names = machine_names() | {n.strip().lower().rstrip(".") for n in allowed_hosts or []}
        self.rooms = rooms if rooms is not None else Rooms()
        # Read once: what this process runs, also when the files are replaced under it.
        self.build = read_build(app_dir)
        self.sweep_interval = sweep_interval
        self._sweep_at = time.monotonic() + sweep_interval
        # Held while a large request is read as JSON and applied (LARGE_REQUEST in rooms.py). Taken
        # before every other lock.
        self.large_requests = threading.Lock()
        handler = functools.partial(AppHandler, directory=app_dir)
        super().__init__(address, handler)

    def answers_to(self, name: str) -> bool:
        """Whether a request for the host name `name` (lower case, no port) is meant for this
        server: an IP address, localhost, this machine's name or one given with --allow-host."""
        return (
            is_ip_literal(name)
            or name == "localhost"
            or name.endswith(".localhost")
            or name in self.host_names
        )

    def colleague_urls(self) -> list[str]:
        """The addresses colleagues can open, as the server printed them at start."""
        host, port = self.server_address[:2]
        return share_urls(host, port, local_ipv4_addresses())[1]

    def service_actions(self):
        # serve_forever calls this about twice a second, in its own thread. A room that
        # expired is removed when someone asks for it; this frees the ones nobody asks for
        # again (room-server spec, "Empty rooms expire").
        super().service_actions()
        now = time.monotonic()
        if now >= self._sweep_at:
            self._sweep_at = now + self.sweep_interval
            self.rooms.sweep()

    def server_close(self):
        # Ends the event streams, so that their threads finish.
        self.rooms.close()
        super().server_close()

    def server_bind(self):
        # HTTPServer.server_bind looks up the host's full name, a DNS query that can hang on
        # company networks. Nothing here needs the name.
        socketserver.TCPServer.server_bind(self)
        host, port = self.server_address[:2]
        self.server_name = host
        self.server_port = port


def machine_names() -> set[str]:
    """This machine's name as the system gives it, its first part, and that part with .local,
    the name macOS and Linux announce on the local network. A full name with the company's
    domain would need a DNS query, which can hang (see server_bind); --allow-host adds it."""
    try:
        name = socket.gethostname().lower().rstrip(".")
    except OSError:
        return set()
    if not name:
        return set()
    short = name.split(".", 1)[0]
    return {name, short, short + ".local"}


def local_ipv4_addresses() -> list[str]:
    """The machine's IPv4 addresses other than loopback, sorted."""
    found = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            found.add(info[4][0])
    except OSError:
        pass
    # Connecting a UDP socket sends no packet; it only picks the interface that would be used
    # for that address, which adds the address of the default route.
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(("10.255.255.255", 1))
            found.add(probe.getsockname()[0])
    except OSError:
        pass
    return sorted(a for a in found if not a.startswith("127.") and a != "0.0.0.0")


def share_urls(host: str, port: int, addresses: list[str]) -> tuple[list[str], list[str]]:
    """The URLs to open on this machine and the URLs to give to colleagues."""
    if host in (ALL_INTERFACES, ""):
        return ["http://localhost:%d/" % port], ["http://%s:%d/" % (a, port) for a in addresses]
    if host in ("127.0.0.1", "localhost"):
        return ["http://localhost:%d/" % port], []
    return ["http://%s:%d/" % (host, port)], ["http://%s:%d/" % (host, port)]
