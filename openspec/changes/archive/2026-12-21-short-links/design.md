# Design

## Context

The server is threaded, one thread per connection, with a lock per room that every change takes.
The page learns about the room it is in from the welcome, the first event of its stream. Why the
exception to ADR-6HK9Y204 exists and what it costs is in ADR-6HTEJJTC.

## Goals / Non-Goals

**Goals:**
- With the options off, the server and the page behave exactly as before; the welcome too.
- A slow is.gd holds up only the requests for that one room's short link.

**Non-Goals:**
- Another shortener, a short link of one's own choice, or one that expires with the room.
- An option or an environment variable for the service's address: tests replace it in the process.

## Decisions

**The server asks, from its own module.** `shortlink.py` holds a `Shortener` whose service address
and timeout are arguments of the constructor. `Rooms.shortener` is `None` while short links are
off, and that one value decides everything: the 404, the field in the welcome and the request.
Asking from the browser would need another origin in the Content Security Policy (ADR-6HR8ZMTT).

**The welcome says it, with `shortLinks: true`, and only when they are on.** Everyone in a room
gets it, the one who shared and those who joined. `/api/addresses` is asked only on the server's own
machine, and the answer to a new room reaches only its maker.

**A lock of its own per room.** The first request holds it while it asks is.gd; the others for
that room wait and find the kept link. The room's own lock is not taken, so drawing goes on. A
failure is remembered for a minute: otherwise each request that waited would try again after the
one before it, one timeout after the other.

**The link has to be the address the page itself was reached at**, compared with the `Host` of the
request. A page cannot set that header. Checking only that the server answers to the host would
let any IP address through, as the server answers to all of them.

**An address of the page's own machine gets no short link.** The room keeps one link, and one that
leads to `localhost` would be the wrong one for everybody else.

**No short link is a normal answer**, status 200 with `{"link": null}`: a browser logs an error
for any failed request, and the user can do nothing about it.

## Risks / Trade-offs

- [is.gd learns the room link and its code can be guessed] → off by default, and `--unsafe` says it.
- [A room reached under two names keeps the short link of the first one that asked] → accepted; the
  room link beside it is always the page's own.
- [The timeout counts each wait for the network, not the sum] → only that room's short link waits.
