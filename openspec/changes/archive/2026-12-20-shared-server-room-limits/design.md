# Design

## Context

`Rooms.create` calls `_evict` at the limit, which sorts the rooms by `empty_since` and closes
the first that is still empty. A new room sets `empty_since` to the moment it was made, so it
is a candidate at once. `Stream.put` counts every event but the welcome against `limit`
(`MAX_WAITING`, 8 MB); the request thread takes the welcome with `get` and then blocks in
`wfile.write` until the kernel has taken all of it, while the room goes on putting events.
The 30-second socket timeout (server spec, "A connection that stalls is closed") does not
fire on a slow line, which still takes bytes. The choices themselves were made on issue #53:
see proposal.md.

## Goals / Non-Goals

**Goals:**
- The maker of a room always gets to join it, also at the limit.
- A loop that only makes rooms pushes out at most 10 rooms people used.
- A joiner whose line can carry the board can also carry as much in events behind it.

**Non-Goals:**
- Limits per client address: behind a reverse proxy every request comes from the proxy, and
  trusting `X-Forwarded-For` needs an option and a proxy list. Who may reach the server stays
  a matter for the network or a proxy (ADR-6HK9Y3J5).
- A script that joins and leaves each room it makes can still push out used rooms; README says
  so.

## Decisions

**A room remembers whether anyone ever joined.** `Room.joined` is set in `join`; `made` is the
clock when the room was made. `_evict` builds two lists: rooms with `not joined` and
`clock() - made >= FRESH` (60 s), ordered by `made`, then rooms with `joined` and an
`empty_since`, ordered by `empty_since`. It closes the first that `close_if_empty` still lets
close. A room nobody joined that is younger than `FRESH` is in neither list. Alternative: give
a new room an `empty_since` in the future. That mixes the two orders into one number and makes
expiry wrong.

**At most 10 rooms nobody joined.** The minute alone does not stop a fast loop: its rooms are
all younger than a minute and protected, so the rooms people used are the only ones that may
give way, and a loop of 100 rooms empties a server in a second. With the cap, `create` first
counts the rooms nobody joined; at 10 it removes the oldest of them past its minute
(`_evict(only_unjoined=True)`) or refuses with 503, before the limit on all rooms applies. Ten
colleagues who share in the same minute and none of whom joins yet are the only legitimate
case the cap refuses. Alternative: a limit per client address, out for the reason under
Non-Goals.

**60 seconds.** The browser joins right after the POST that made the room; a minute covers a
slow page and a name dialog, and is short enough that a loop is refused quickly rather than
holding the server. It is a constant, not an option: nobody has asked to tune it.

**The welcome's allowance lasts until the stream caught up.** `put(welcome, counted=False)`
records its length as `allowance`; `put` compares with `max(limit, allowance)`. The welcome is
written once the request thread asks for the next event, so `get` notes that the welcome was
taken, and on the next call drops the allowance as soon as no more than `limit` waits. No
change in the handler is needed. Alternative: drop the allowance as soon as the welcome is
written. A stream that waited for 12 MB would then be closed by the very next event, which
brings back the loop the change removes. Memory per stream stays below the board limit plus
one request.

## Risks / Trade-offs

- [A loop keeps 10 rooms younger than a minute, and a colleague's Share gets 503 while it
  runs] → The loop shows in the log, one line per request; access control at a proxy is the
  remedy README names.
- [A stream may hold up to about 20 MB instead of 8 MB while it takes a large board] → Bounded
  by the board limit, and only for streams of rooms with such boards.
