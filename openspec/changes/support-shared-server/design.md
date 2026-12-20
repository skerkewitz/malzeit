# Design

## Context

See proposal.md for why. What the code does today:

- `Rooms` (`server/malzeit_server/rooms.py`) is a dictionary of rooms by id behind one lock.
  `create` adds a room, `get` finds one, nothing removes one. Each `Room` has a lock of its
  own.
- A person is in `Room.people` from their first event stream until 10 seconds after their
  last stream closed (`GRACE`), or until their `leave` message.
- A stream is a `queue.Queue()` without a bound. `Room._broadcast` puts every event into the
  queue of every stream, and the request thread in `handler.py` takes them out and writes
  them to the socket with a blocking write. A browser that does not read fills the socket's
  buffers, the write blocks, and the queue grows.
- When an event stream is refused with 404, the browser treats the room as gone and offers
  the copy it kept (`web/src/room/transport.ts`, `RoomGoneDialog.svelte`). When a stream
  drops, `EventSource` connects again by itself; the new stream starts with a `welcome` that
  holds the whole board and the ids of the person's changes the room has applied, and
  `RoomSession.welcome` sends the pending changes that are not among them again.

The server uses the standard library only and runs on Python 3.9 (ADR-6HK9Y1XX). Server-Sent
Events and POST stay (ADR-6HPH4VR6). The server knows add, remove and set, and nothing about
what the objects are.

## Goals / Non-Goals

**Goals:**

- The memory of a server that runs for weeks is bounded by its options, whatever the browsers
  do.
- A room is never removed while someone is in it.
- A server started for one call behaves as before without any option.

**Non-Goals:**

- `Origin` or `Host` checks, socket timeouts, limits on the patches of a change, access
  control. Each is a change of its own.
- Writing rooms to disk. ADR-6HM066BZ decided against it, and expiry makes it less needed, not
  more.
- A bound on the memory in bytes over all rooms. The limit counts rooms; each room has its
  own limits on board and pictures already.

## Decisions

### A room knows since when it is empty

`Room.empty_since` is the time the room became empty, or `None` while someone is in it: set
when the room is made, cleared in `join`, set again in `_remove` when the last person goes.
"In the room" is `Room.people`, so the 10 seconds of grace count as being in it, and a reload
by the last person does not start the time. The time comes from a clock given to `Rooms`
(`time.monotonic` by default), which the tests replace, as they already do with `grace` and
`keepalive`.

### Expiry is checked on lookup and swept once a minute

`Rooms.get` treats a room whose time has passed as gone and removes it, so the link stops
working at the time the option says. `Rooms.create` removes every expired room before it
counts. An idle server gets neither call, so `AppServer.service_actions`, which
`serve_forever` calls about twice a second, runs `Rooms.sweep()` once a minute; that frees the
memory of rooms nobody asks for again.

Alternatives: a `threading.Timer` per empty room, cancelled on join, costs a sleeping thread
per empty room and a cancel that can race with the join. A sweeping thread of its own is one
more thing to stop when the server closes; `service_actions` runs in the thread that is there
anyway.

### Removing a room and joining it cannot cross

Between `Rooms.get` and `Room.join` another thread may remove the room. The joiner would then
sit in a room no link leads to, with a stream that looks fine and changes the server answers
with 404. So a room is removed under its own lock: `Rooms` takes the room's lock, checks again
that nobody is in it, and sets `Room.closed`. `join`, `handle`, `put_picture` and `picture`
check the flag under the same lock and answer "no such room" (404). The locks are always
taken in the order `Rooms`, then `Room`.

### At the limit the room that has been empty longest gives way

`Rooms.create` at the limit removes the room with the oldest `empty_since` and adds the new
one. If no room is empty it raises `MessageError` with status 503, which the handler turns
into the answer like every other refusal.

Alternatives: refusing every new room at the limit would make a server unusable for up to a
day while it holds a hundred rooms nobody is in. Removing the least recently used room, empty
or not, would end a call that is running. The browsers of an evicted room still hold their
copies.

The default of 100 is far more calls than run at once in the companies malzeit is for (see
`docs/vision.md`, "Who uses it"), and small enough that a script that makes rooms in a loop
cannot fill the memory with empty boards: a board as drawn is some hundred kilobytes.

### A stream is bounded by the characters that wait, not by the number of events

A new class `Stream` replaces `queue.Queue`. It counts the characters of the events that wait
and refuses an event that would bring them above `MAX_WAITING`, 8 MB.

Events differ too much in size for a count: a pointer is about 100 characters, a pasted part
of a board up to 4 MB (`MAX_REQUEST`). A count that lets a second of pointers from eight
people through (240 events) would let a gigabyte of large changes through, and one that bounds
the large changes would close a stream after a blink of pointers. The length of the encoded
event is what the memory holds, up to the few characters outside ASCII that take more than
one byte; it costs nothing to measure, and it does not depend on how `encode` builds the
event.

8 MB is twice the largest request, so the largest change still fits behind another. Pointers
from seven colleagues are about 30 kB a second, so a browser that stopped reading is cut off
after a few minutes of pointers alone.

The `welcome` is not counted. It can be 20 MB (`MAX_BOARD`), and if it counted, the stream of
a large board would be closed as soon as the next event came, on every try.

### A closed stream is taken from the room at once, and its connection is shut down

The request thread of a stream that does not keep up is usually blocked in its write, so an
end marker in the queue would never reach it. When `Stream.put` refuses an event, the room
therefore does not wait for that thread:

- the stream drops what waited and takes no more events;
- `Room` takes it out of the person's streams and starts the grace period if it was the last,
  as `close_stream` does, so the person leaves the room after 10 seconds unless a new stream
  comes;
- the stream calls a function the handler registered, which shuts the socket down
  (`socket.shutdown`). That ends the blocked write with an error, and the request thread
  finishes.

`Room._remove` (a `leave` message) and `Room.close` (the server stops) end streams the same
way. Shutting the socket down is not a timeout: a browser that reads slowly but steadily is
never cut off, however long a write takes. Timeouts on sockets stay a change of their own.

### The browser needs no new code for a closed stream

To the browser a closed stream is a dropped connection: `EventSource` reports an error and
connects again after about three seconds, within the grace period, so the person keeps their
colour. The `welcome` of the new stream replaces what the browser knows of the board, and the
changes the room has not applied go again. Two tests prove it: a server test that holds a
stream without reading until the server closes it and then opens a new one, and a browser
test with two pages on a server whose bound is small.

### A full server answers 503, and the browser says what that means

`createRoom` in `web/src/ui/room.ts` throws an error that carries the status. `App.svelte`
shows "The server has no free room: every room it can hold is in use. The board was not
shared." for 503 and keeps "The server could not start a room." for everything else. 503 is
the status for a server that cannot take a request for now; 413 is taken by a board or picture
that is too large.

### Two options, in hours and in rooms

`--empty-room-hours` takes a number above 0, fractions allowed (`0.5` is half an hour).
`--max-rooms` takes a whole number from 1. There is no value for "never": a server that
should keep empty rooms for a year can say `--empty-room-hours 8760`. The bound of a stream
gets no option; it protects the server and nobody has a reason to change it per installation.

### Browser tests start servers of their own

The browser tests share one server on port 8765, which must keep its defaults. The new tests
start a server per test on a free port (`--port 0`; the server prints the port it got) with
`--max-rooms` and `--empty-room-hours` as the test needs. For the stream bound, which has no
option, `web/e2e/small_server.py` starts the server through `cli.start` and lowers
`Rooms.stream_limit`.

### A decision record

This change decides that malzeit runs on a laptop or on a shared server, both supported from
the same code, and that empty rooms expire. The record amends ADR-6HM066BZ, which let a room
live until the server stops and accepted that a long-running server grows.

## Risks / Trade-offs

- [At the limit, the only empty room may be one that was made a moment ago and whose maker
  has not joined yet; the next new room removes it] → The maker sees "The server could not
  start a room" or "The room is gone" and keeps their board. It needs a server at its limit
  with every other room in use.
- [Anyone who reaches the port can make rooms in a loop and so remove every empty room] → The
  browsers keep their copies and offer to share them again. Who may reach the server is not
  part of this change.
- [Someone joining a board of many megabytes over a slow line, in a room where others draw,
  can collect more than 8 MB behind the `welcome` and be closed again and again] → It needs a
  board far larger than a drawn one. `MAX_WAITING` is one constant to raise if it happens.
- [100 rooms at their limits are 12 GB: 20 MB of board and 100 MB of pictures each] → The
  README says so next to `--max-rooms`. A bound in bytes over all rooms would be a change of
  its own.
- [`socket.shutdown` from another thread ends a blocked write on Linux and macOS; I have not
  run it on Windows] → The room does not depend on it: the stream is out of the room and its
  events are dropped before the socket is touched. Only the request thread would stay.
- [`time.monotonic` stands still on some systems while the machine sleeps] → An empty room
  on a laptop that sleeps lives longer by that time. On a server it makes no difference.
