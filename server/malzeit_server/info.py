"""The page /info: which build this server runs, and its limits (server spec, "The info page")."""

from __future__ import annotations

import html
import json
import os
import re
from datetime import datetime
from urllib.parse import parse_qs

from malzeit_server.rooms import MAX_BOARD, MAX_PICTURE, MAX_PICTURE_PIXELS, MAX_REQUEST, Rooms

UNKNOWN = {"version": "", "commit": "", "built": ""}

# What the parts of a build look like; anything else, in the file or in the address of the
# page, counts as not known.
PARTS = {
    "version": re.compile(r"[0-9A-Za-z.+-]{1,40}"),
    "commit": re.compile(r"[0-9A-Za-z-]{1,80}"),
    "built": re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z"),
}


def _checked(parts) -> dict[str, str]:
    return {
        name: parts[name] if isinstance(parts.get(name), str) and shape.fullmatch(parts[name]) else ""
        for name, shape in PARTS.items()
    }


def read_build(app_dir: str) -> dict[str, str]:
    """The build information Vite wrote next to the app; empty where it is not known."""
    try:
        with open(os.path.join(app_dir, "build.json"), encoding="utf-8") as f:
            parts = json.load(f)
    except (OSError, ValueError):
        return dict(UNKNOWN)
    return _checked(parts) if isinstance(parts, dict) else dict(UNKNOWN)


def _build_rows(build: dict[str, str]) -> list[tuple[str, str]]:
    built = build["built"]
    try:
        built = datetime.strptime(built, "%Y-%m-%dT%H:%MZ").strftime("%Y-%m-%d %H:%M UTC")
    except ValueError:
        built = "unknown"
    return [
        ("Version", "v" + build["version"] if build["version"] else "unknown"),
        ("Commit", build["commit"] or "unknown"),
        ("Built", built),
    ]


def _table(rows: list[tuple[str, str]]) -> str:
    return "<table>%s</table>" % "".join(
        '<tr><th scope="row">%s</th><td>%s</td></tr>' % (html.escape(name), html.escape(value)) for name, value in rows
    )


def _mb(size: int) -> str:
    return "%g MB" % (size / (1024 * 1024))


def info_page(build: dict[str, str], rooms: Rooms, query: str) -> bytes:
    """The page. `query` may name the build of the tab that links here. It says nothing about
    who uses the server or where it listens: the host names, the address and the rooms in use
    stay out, since anyone who reaches the server can open it."""
    tab = _checked({name: values[0] for name, values in parse_qs(query).items()})
    differs = ""
    if tab["version"] and tab != build:
        differs = (
            '<p class="differs">The tab you came from runs another build than this server. '
            "Reload it to get the server's.</p><h2>Your tab</h2>" + _table(_build_rows(tab))
        )
    settings = _table(
        [
            ("Hours an empty room is kept", "%g" % (rooms.expiry / 3600)),
            ("Most rooms at a time", f"{rooms.max_rooms:,}"),
            ("Most objects on a room's board", f"{rooms.max_objects:,}"),
            ("Most patches in one change", f"{rooms.max_patches:,}"),
        ]
    )
    limits = _table(
        [
            ("Size of a room's board", _mb(MAX_BOARD)),
            ("Pictures of a room", _mb(rooms.picture_limit)),
            ("One picture", "%s, %s million pixels" % (_mb(MAX_PICTURE), "%g" % (MAX_PICTURE_PIXELS / 1e6))),
            ("One request", _mb(MAX_REQUEST)),
            ("Events waiting for one browser", _mb(rooms.stream_limit)),
        ]
    )
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<link rel="icon" href="data:,"><link rel="stylesheet" href="/info.css">'
        "<title>About malzeit</title></head><body><h1>malzeit</h1>"
        + differs
        + "<h2>This server</h2>"
        + _table(_build_rows(build))
        + "<h2>Settings</h2>"
        + settings
        + "<h2>Fixed limits</h2>"
        + limits
        + "</body></html>\n"
    ).encode("utf-8")
