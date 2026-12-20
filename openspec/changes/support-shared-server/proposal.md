# Proposal

## Why

The vision says malzeit "runs on your own machine or on a server at work", but only the first
is built and documented: one person unzips the release, starts it for a call and stops it
afterwards. Whether colleagues can reach a laptop at all is an open question there, because
company firewalls and VPNs often block connections between client machines. The owner decided
that both ways are supported, from the same code. A server that runs for weeks needs three
things the code lacks today:

- `Rooms` never removes a room. Each room may hold a board of 20 MB and 100 MB of pictures,
  and anyone who reaches the port can make rooms.
- Each person's event stream has a queue without a bound. A browser that stops reading, such
  as a laptop gone to sleep, collects every broadcast: pointers up to 30 times a second per
  person, and work in progress.
- The README says nothing about running malzeit as a service.

## What Changes

- A room with nobody in it expires: the server removes it, with its board and pictures, 24
  hours after the last person left, or after it was made if nobody ever joined. The option
  `--empty-room-hours` sets another time. Opening the link of an expired room behaves as it
  does today after a restart: malzeit says the room is gone and offers to share the copy the
  browser kept.
- The server holds at most 100 rooms; `--max-rooms` sets another number. At the limit, a new
  room takes the place of the room that has been empty longest. Only when every room has
  someone in it does the server refuse a new one, and the browser says so in a message.
- The server holds at most 8 MB of events for one stream that is not being read. A stream
  that falls further behind is closed. The browser connects again by itself and gets the
  board as it is then, so nothing is lost.
- `README.md` gets a section on running malzeit as a shared server: the command, an example
  systemd unit, what expires and when, the two options, and what a reverse proxy in front has
  to do.
- A decision record: malzeit runs on a laptop or on a shared server, both supported from the
  same code, and empty rooms expire. It amends ADR-6HM066BZ. `docs/vision.md` is brought in
  step where it describes how malzeit is run; its open question about reaching a laptop
  stays.

The zip, the start scripts and the defaults for a call on a laptop stay as they are: a server
started for a call never comes near 24 hours or 100 rooms.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: rooms stay in memory only until they have been empty for a set time; the number
  of rooms has a limit; a stream that does not keep up is closed.
- `rooms`: a room link can lead to no room because the room expired; a server without a free
  room refuses to share, and malzeit says so; a stream the server closed is a short drop.

## Impact

- `server/malzeit_server/rooms.py`: when a room became empty, expiry and the room limit in
  `Rooms`, and a bounded stream in place of `queue.Queue`.
- `server/malzeit_server/handler.py`: the event loop of a stream ends its connection when the
  stream is closed.
- `server/malzeit_server/server.py` and `cli.py`: the regular removal of expired rooms, and
  the two options.
- `web/src/ui/room.ts`, `App.svelte`, `RoomGoneDialog.svelte`: the message for a server
  without a free room, and the wording of "The room is gone".
- `server/tests/` and `web/e2e/`: tests with the times and limits injected.
- `README.md`, `docs/vision.md`, `docs/ADR.md` with a new record, `CLAUDE.md` and
  `openspec/config.yaml` where they state how long a room lives.
- No new dependency. The room interface gains one answer: `POST /api/rooms` may be refused
  with status 503.
