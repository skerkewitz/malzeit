#!/usr/bin/env python3
"""A malzeit server whose event streams hold few characters, for shared-server.spec.ts.

    python3 e2e/small_server.py <characters> [options of server/run.py]

The bound of a stream (room-server spec, "A stream that does not keep up is closed") has no option
on the command line, and at its 8 MB no browser test would reach it. This starts the server
as server/run.py does and lowers the bound afterwards. The largest event does not count against
the bound, and a browser takes each event at once: so that one large change closes the streams of
a room, as for browsers that stopped reading, it counts here.
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "server"))

from malzeit_server import cli, rooms  # noqa: E402  (after the path is set)


class SmallStream(rooms.Stream):
    """A stream that ends at an event larger than its bound."""

    def put(self, data: str, counted: bool = True) -> bool:
        if counted and len(data) > self.limit:
            self.end()
            return False
        return super().put(data, counted)


def main() -> int:
    limit = int(sys.argv[1])
    try:
        server = cli.start(cli.parse_args(sys.argv[2:]), sys.stdout)
    except cli.StartError as error:
        sys.stdout.write("malzeit: %s\n" % error)
        return 1
    rooms.Stream = SmallStream
    # Rooms made from now on give their streams this bound.
    server.rooms.stream_limit = limit
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
