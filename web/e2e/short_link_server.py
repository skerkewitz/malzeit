#!/usr/bin/env python3
"""A malzeit server with short links on and a stand-in for is.gd, for short-links.spec.ts.

    python3 e2e/short_link_server.py works|refuses [options of server/run.py]

No test may ask is.gd, and the address of the service has no option on the command line. This
starts the server as server/run.py does and has it ask a small server in this process instead,
which gives each request a short link with a new code, or refuses every one.
"""

import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "server"))

from malzeit_server import cli  # noqa: E402  (after the path is set)
from malzeit_server.shortlink import Shortener  # noqa: E402


class Service(BaseHTTPRequestHandler):
    works = True
    asked = 0

    def do_GET(self):
        Service.asked += 1
        body = b"https://is.gd/Test%02d" % Service.asked if Service.works else b"Error: refused"
        self.send_response(200 if Service.works else 502)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        pass


def main() -> int:
    Service.works = sys.argv[1] == "works"
    # A proxy of the machine that runs the tests must not see the request.
    os.environ["no_proxy"] = "*"
    service = ThreadingHTTPServer(("127.0.0.1", 0), Service)
    threading.Thread(target=service.serve_forever, daemon=True).start()
    server = cli.start(cli.parse_args(["--allow-short-links", "--unsafe", *sys.argv[2:]]), sys.stdout)
    # The server answers nothing before serve_forever, so every room asks this one.
    server.rooms.shortener = Shortener("http://127.0.0.1:%d/create.php" % service.server_address[1])
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
