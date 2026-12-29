"""Which addresses become links. The app asks the browser's `new URL` (allowedLink in web/src/engine/markdown.ts); this
follows the rules of the URL standard (https://url.spec.whatwg.org/) as far as they decide whether there is a link.

Python's urllib.parse takes nearly everything for an address, so it does not answer that. Not followed for hosts with
letters outside ASCII: the rules for text from right to left, for joiners and for labels in Punycode (`xn--`) next to
such letters, and characters that a browser's version of Unicode knows and Python's does not.

Here a browser is followed and the app is not: the app refuses a `mailto://` address with two backslashes, or one and a
line separator (U+2028 or U+2029), typed before an @ in front of the host, as in `[a](mailto://u\\\\@x/)`.
"""

from __future__ import annotations

import ipaddress
import re
import unicodedata
from urllib.parse import unquote_to_bytes

ON_BOARD = re.compile(r"#[0-9a-f]{8}(?:(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?", re.IGNORECASE)
"""The address of an object on the same board."""
SCHEME = re.compile(r"(https?|mailto):", re.IGNORECASE | re.ASCII)
WEB_SLASHES = re.compile(r"[/\\]*")
WEB_HOST_END = re.compile(r"[/?#\\]")
MAIL_HOST_END = re.compile(r"[/?#]")
CONTROL_OR_SPACE = "".join(map(chr, range(0x21)))
NOT_IN_HOST = re.compile(r"[\0\t\n\r #/:<>?@\[\\\]^|]")
NOT_IN_WEB_HOST = re.compile(r"[\0-\x20#/:<>?@\[\\\]^|%\x7f]")
PORT = re.compile(r"0*[0-9]{0,5}")
LAST_NUMBER = re.compile(r"(?:^|\.)(?:[0-9]+|0[xX][0-9a-fA-F]*)\.?$")
DOTS = re.compile("[\u3002\uff0e\uff61]")
LEFT_OUT = re.compile("[\u00ad\u034f\u180b-\u180f\u200b\u2060-\u2064\u206a-\u206f\ufe00-\ufe0f\ufeff]")
"""Characters that a host may hold and that are dropped from it."""


def allowed(address: str) -> bool:
    """Whether a link may have `address`: one of the web, of a mailbox, or of an object on the board."""
    if ON_BOARD.fullmatch(address):
        return True
    address = re.sub(r"[\t\n\r]", "", address.strip(CONTROL_OR_SPACE))
    scheme = SCHEME.match(address)
    if not scheme:
        return False
    start = scheme.end()
    if scheme[1].lower() != "mailto":
        start = WEB_SLASHES.match(address, start).end()  # type: ignore[union-attr]
        end = WEB_HOST_END.search(address, start)
        return web_authority(address[start : end.start() if end else len(address)])
    if not address.startswith("//", start):
        return address[start : start + 1] not in ("", "?", "#")
    end = MAIL_HOST_END.search(address, start + 2)
    return bool(end) and end[0] == "/" and _mail_authority(address[start + 2 : end.start()])


def web_authority(authority: str) -> bool:
    """Whether `authority`, what stands between the slashes and the path, names a host."""
    host, port = split_port(authority[authority.rfind("@") + 1 :])
    if not host or not port_fits(port):
        return False
    if host[0] == "[":
        return _ip6(host)
    read = web_host(host)
    return bool(read) and (not LAST_NUMBER.search(read) or _ip4(read))


def _mail_authority(authority: str) -> bool:
    host, port = split_port(authority[authority.rfind("@") + 1 :])
    if not host:
        return not authority
    return port_fits(port) and (_ip6(host) if host[0] == "[" else not NOT_IN_HOST.search(host))


def split_port(host: str) -> tuple[str, str]:
    """The host and the port behind its colon; the colons in brackets belong to the host."""
    colon = host.find(":", host.find("]") + 1 if host.startswith("[") else 0)
    return (host, "") if colon < 0 else (host[:colon], host[colon + 1 :])


def port_fits(port: str) -> bool:
    return bool(PORT.fullmatch(port)) and int(port[-5:] or 0) < 65536


def web_host(host: str) -> str | None:
    """`host`, or some of its labels, as a browser reads it, or None when it holds what no host may."""
    if "%" in host:
        host = unquote_to_bytes(host.encode("utf-8", "surrogatepass")).decode("utf-8", "replace")
    if not host.isascii():
        # A browser also writes such a host in small letters, which never decides whether it is one.
        host = unicodedata.normalize("NFKC", LEFT_OUT.sub("", DOTS.sub(".", host)))
        if any(c == "\ufffd" or unicodedata.category(c)[0] in "CZ" for c in host):
            return None
        for label in host.split("."):
            if label and (unicodedata.category(label[0])[0] == "M" or (label[:4].lower() == "xn--" and not label.isascii())):
                return None
    return None if NOT_IN_WEB_HOST.search(host) else host


def _ip4(host: str) -> bool:
    parts = host[:-1].split(".") if host.endswith(".") else host.split(".")
    if len(parts) > 4:
        return False
    numbers = []
    for part in parts:
        base = 16 if part[:2].lower() == "0x" else 8 if len(part) > 1 and part[0] == "0" else 10
        digits = (part[2:] if base == 16 else part).lstrip("0")
        if not part or not re.fullmatch({16: "[0-9a-fA-F]*", 10: "[0-9]*", 8: "[0-7]*"}[base], digits) or len(digits) > 11:
            return False
        numbers.append(int(digits or "0", base))
    return all(n < 256 for n in numbers[:-1]) and numbers[-1] < 256 ** (5 - len(numbers))


def _ip6(host: str) -> bool:
    try:
        ipaddress.IPv6Address(host[1:-1])
    except ValueError:
        return False
    return host[-1] == "]" and "%" not in host
