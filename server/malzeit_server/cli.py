"""The command line: parse the options, check the build, start, print where, serve."""

from __future__ import annotations

import argparse
import errno
import ipaddress
import math
import os
import sys
from typing import TextIO

from malzeit_server.rooms import EXPIRY, MAX_OBJECTS, MAX_PATCHES, MAX_ROOMS, MAX_SAFE_INTEGER, Rooms
from malzeit_server.server import ALL_INTERFACES, AppServer, local_ipv4_addresses, share_urls
from malzeit_server.shortlink import Shortener

DEFAULT_PORT = 8080
DEFAULT_APP_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "web", "dist"
)
BUILD_COMMAND = "cd web && npm ci && npm run build"
# errno.EADDRINUSE on Linux and macOS; Windows reports WSAEADDRINUSE.
ADDRESS_IN_USE = {errno.EADDRINUSE, 10048}


NETWORK_NOTICE = (
    "Anyone on this network can open malzeit, but a room only with its link. "
    "--host 127.0.0.1 keeps it to this machine."
)


SHORT_LINKS_NEED_UNSAFE = (
    "--allow-short-links needs --unsafe as well. It sends the link of every room to is.gd, an "
    "outside service, and the code of a short link has six characters, which can be guessed: "
    "whoever has a room's link can join it. That is fine for a demo and wrong for a server at "
    "work. Add --unsafe to accept this, or leave --allow-short-links out."
)
SHORT_LINKS_NOTICE = "Short links are on: is.gd, an outside service, learns the link of every room."


def is_loopback(host: str) -> bool:
    """True for an address only this machine can reach, such as 127.0.0.1 or localhost."""
    if host == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


class StartError(Exception):
    """A problem that stops the server from starting, with the message for the user."""


def _hours(text: str) -> float:
    """The value of --empty-room-hours: a number of hours above 0."""
    try:
        hours = float(text)
    except ValueError:
        hours = 0.0
    if not (hours > 0 and math.isfinite(hours)):
        raise argparse.ArgumentTypeError("%r is not a number of hours above 0" % text)
    return hours


def _count(text: str) -> int:
    """The value of --max-rooms: a whole number from 1."""
    try:
        count = int(text)
    except ValueError:
        count = 0
    if count < 1:
        raise argparse.ArgumentTypeError("%r is not a whole number from 1" % text)
    return count


def _limit(text: str) -> int:
    """The value of --max-objects and --max-patches: a whole number from 1 up to the largest a
    browser reads exactly, as the welcome hands it to the browsers (room-server spec, "Options for
    the board limits"). Above about 500,000 the 24 MB request and the 20 MB board decide first."""
    try:
        count = int(text)
    except ValueError:
        count = 0
    if not 1 <= count <= MAX_SAFE_INTEGER:
        # A larger number would reach the browsers as another number.
        raise argparse.ArgumentTypeError("%r is not a whole number from 1 to %d" % (text, MAX_SAFE_INTEGER))
    return count


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="malzeit",
        description="Serve the malzeit whiteboard to this machine and the network.",
    )
    parser.add_argument(
        "--host",
        default=ALL_INTERFACES,
        help="address to listen on (default: %(default)s, every network interface; "
        "127.0.0.1 for this machine only)",
    )
    parser.add_argument(
        "--port", type=int, default=DEFAULT_PORT, help="port to listen on (default: %(default)s)"
    )
    parser.add_argument(
        "--app-dir",
        default=DEFAULT_APP_DIR,
        help="folder of the built browser app (default: web/dist next to the server)",
    )
    parser.add_argument(
        "--empty-room-hours",
        type=_hours,
        default=EXPIRY / 3600,
        metavar="HOURS",
        help="hours a room stays with nobody in it before it is removed (default: %(default)g)",
    )
    parser.add_argument(
        "--max-rooms",
        type=_count,
        default=MAX_ROOMS,
        metavar="ROOMS",
        help="the most rooms held at a time; at the limit a new room takes the place of one "
        "nobody is in: first the oldest that nobody ever joined, unless it was made in the last minute, "
        "then the one that has been empty longest (default: %(default)s)",
    )
    parser.add_argument(
        "--max-objects",
        type=_limit,
        default=MAX_OBJECTS,
        metavar="OBJECTS",
        help="the most objects a room's board holds; a larger board is not shared and a change "
        "that would pass it is refused (default: %(default)s)",
    )
    parser.add_argument(
        "--max-patches",
        type=_limit,
        default=MAX_PATCHES,
        metavar="PATCHES",
        help="the most patches (objects added, removed or changed) of one change; a larger change "
        "is refused (default: %(default)s)",
    )
    parser.add_argument(
        "--allow-host",
        action="append",
        default=[],
        metavar="NAME",
        help="a host name the server answers to besides IP addresses, localhost and this "
        "machine's name, such as the name of a proxy in front of it; may be given more than once",
    )
    parser.add_argument(
        "--allow-short-links",
        action="store_true",
        help="show a short link from is.gd next to a room's link, for demos; is.gd then learns "
        "every room link, and a short link can be guessed, so this needs --unsafe (default: off)",
    )
    parser.add_argument(
        "--unsafe",
        action="store_true",
        help="accept an option that weakens the protection of the rooms, which is "
        "--allow-short-links; does nothing by itself (default: off)",
    )
    return parser.parse_args(argv)


def start(args: argparse.Namespace, out: TextIO, quiet: bool = False) -> AppServer:
    """Check the options and the build, bind the port and print the addresses. Raises
    StartError."""
    if args.allow_short_links and not args.unsafe:
        raise StartError(SHORT_LINKS_NEED_UNSAFE)
    if not os.path.isfile(os.path.join(args.app_dir, "index.html")):
        raise StartError(
            "The browser app is not built: %s has no index.html.\nBuild it with: %s"
            % (args.app_dir, BUILD_COMMAND)
        )
    try:
        rooms = Rooms(
            expiry=args.empty_room_hours * 3600,
            max_rooms=args.max_rooms,
            max_objects=args.max_objects,
            max_patches=args.max_patches,
            shortener=Shortener() if args.allow_short_links else None,
        )
        server = AppServer(
            (args.host, args.port), args.app_dir, quiet=quiet, rooms=rooms, allowed_hosts=args.allow_host
        )
    except OSError as error:
        if error.errno in ADDRESS_IN_USE or getattr(error, "winerror", None) in ADDRESS_IN_USE:
            raise StartError(
                "Port %d is already in use. Choose another one with --port, for example "
                "--port %d." % (args.port, args.port + 1)
            ) from None
        raise StartError(
            "Cannot listen on %s port %d: %s" % (args.host, args.port, error.strerror or error)
        ) from None

    port = server.server_address[1]
    here, shared = share_urls(args.host, port, local_ipv4_addresses())
    out.write("malzeit is running. Open it on this machine:\n")
    for url in here:
        out.write("  %s\n" % url)
    if shared:
        out.write("Colleagues can open:\n")
        for url in shared:
            out.write("  %s\n" % url)
    if not is_loopback(args.host):
        out.write(NETWORK_NOTICE + "\n")
    if args.allow_short_links:
        out.write(SHORT_LINKS_NOTICE + "\n")
    out.write("Press Ctrl+C to stop.\n")
    out.flush()
    return server


def main(argv: list[str] | None = None, out: TextIO = sys.stdout) -> int:
    args = parse_args(argv)
    try:
        server = start(args, out)
    except StartError as error:
        out.write("malzeit: %s\n" % error)
        return 1
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        out.write("\nmalzeit stopped.\n")
    finally:
        server.server_close()
    return 0
