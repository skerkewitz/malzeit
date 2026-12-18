# ADR-6HK9Y1XX: malzeit ships as a release zip whose server is Python with the standard library only

**Context.** malzeit is for sketching during Teams calls at work. Standalone apps are hard to
get installed on work machines, and public online whiteboards are not allowed there for
security reasons. Colleagues have to be able to join a board from their own machines. On
locked-down machines `pip install` is often blocked or goes through a proxy.

**Decision.** A release is a zip on GitHub with the built browser app, a Python server and
start scripts. The start script runs the server on the user's own machine and prints an
invite link that colleagues open in their browser. The server uses only the Python standard
library: no `pip install`, and no third-party package inside the zip. The same server can run
on a shared web server at work instead of a laptop.

**Alternatives.** A single HTML file opened from disk, with no server: two browsers on
different machines cannot find each other without one. Exchanging WebRTC connection codes by
hand through the Teams chat would work without a server, but it is clumsy, and company
firewalls often block direct connections. Self-hosting an existing whiteboard such as
Excalidraw: it also needs a server, and IT would have to approve it.

**Consequences.** The machine that runs the server needs Python 3; the oldest version to
support is still open, because the version on the work machines is not known yet. A WebSocket
server is not in the standard library (see ADR-6HK9Y7A7). Not yet tested: whether colleagues
can reach a server on a laptop at all. Company firewalls and VPNs often block connections
between client machines; if they do, the shared web server is the way to run it.
