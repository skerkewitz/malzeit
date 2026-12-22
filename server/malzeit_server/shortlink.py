"""The short link of a room, from is.gd: the one request the server makes to another host, and
only when it was started with --allow-short-links and --unsafe (room-server spec, "The short
link of a room"; ADR-6HTEJJTC)."""

from __future__ import annotations

import http.client
import ipaddress
import re
import urllib.error
import urllib.request
from urllib.parse import urlencode

SERVICE = "https://is.gd/create.php"
TIMEOUT = 5.0
"""Seconds to wait for is.gd to take the connection or to send something."""
MAX_ANSWER = 1000
"""The most bytes read of an answer; a short link has about twenty."""
SHORT_LINK = re.compile(r"https://is\.gd/[A-Za-z0-9_]{1,30}")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Makes a redirect an error, so that an answer cannot send the server elsewhere."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Shortener:
    """Asks the service for the short link of an address. The tests give a `service` of their
    own; there is no option for it."""

    def __init__(self, service: str = SERVICE, timeout: float = TIMEOUT):
        self.service = service
        self.timeout = timeout
        self._opener = urllib.request.build_opener(_NoRedirect)

    def __call__(self, link: str) -> str | None:
        """The short link that leads to `link`, or None when the service gives none."""
        request = urllib.request.Request(
            self.service + "?" + urlencode({"format": "simple", "url": link}),
            headers={"User-Agent": "malzeit"},
        )
        try:
            with self._opener.open(request, timeout=self.timeout) as response:
                if response.status != 200:
                    return None
                answer = response.read(MAX_ANSWER).decode("ascii", "replace").strip()
        except urllib.error.HTTPError as error:
            error.close()
            return None
        except (OSError, http.client.HTTPException):
            return None
        return answer if SHORT_LINK.fullmatch(answer) else None


def only_this_machine(name: str) -> bool:
    """Whether the host `name` (lower case, no port) leads each machine to itself."""
    if name == "localhost" or name.endswith(".localhost"):
        return True
    try:
        address = ipaddress.ip_address(name)
    except ValueError:
        return False
    return address.is_loopback or address.is_unspecified
