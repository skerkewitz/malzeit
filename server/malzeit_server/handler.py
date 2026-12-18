"""The HTTP request handler: serves the files of the built app and nothing else."""

from __future__ import annotations

import os
import sys
from http.server import SimpleHTTPRequestHandler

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


class AppHandler(SimpleHTTPRequestHandler):
    """Serves the app folder given as `directory`, without listings or paths outside it."""

    server_version = "malzeit"
    sys_version = ""
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, **CONTENT_TYPES}

    def send_head(self):
        path = self.translate_path(self.path)
        if not _inside(path, self.directory):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        if self.path.startswith("/assets/"):
            self.send_header("Cache-Control", LONG_CACHE)
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        method, _, rest = self.requestline.partition(" ")
        target = rest.rsplit(" ", 1)[0]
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
