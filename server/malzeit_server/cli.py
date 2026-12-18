"""The command line: parse the options, check the build, start, print where, serve."""

from __future__ import annotations

import argparse
import errno
import os
import sys
from typing import TextIO

from malzeit_server.server import ALL_INTERFACES, AppServer, local_ipv4_addresses, share_urls

DEFAULT_PORT = 8080
DEFAULT_APP_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "web", "dist"
)
BUILD_COMMAND = "cd web && npm ci && npm run build"
# errno.EADDRINUSE on Linux and macOS; Windows reports WSAEADDRINUSE.
ADDRESS_IN_USE = {errno.EADDRINUSE, 10048}


class StartError(Exception):
    """A problem that stops the server from starting, with the message for the user."""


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
    return parser.parse_args(argv)


def start(args: argparse.Namespace, out: TextIO, quiet: bool = False) -> AppServer:
    """Check the build, bind the port and print the addresses. Raises StartError."""
    if not os.path.isfile(os.path.join(args.app_dir, "index.html")):
        raise StartError(
            "The browser app is not built: %s has no index.html.\nBuild it with: %s"
            % (args.app_dir, BUILD_COMMAND)
        )
    try:
        server = AppServer((args.host, args.port), args.app_dir, quiet=quiet)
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
