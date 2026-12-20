# Proposal

## Why

Issue #53 lists what the shared server (ADR-6HPJB6KJ) left open. At the limit of 100 rooms the
room that has been empty longest gives way, and a room counts as empty from the moment it was
made: a room shared a moment ago, whose maker has not joined yet, can be the one removed. A
script that makes rooms in a loop pushes out every room people have used. And a joiner on a
slow line with a large board collects events while its welcome is still being written, can
pass the 8 MB bound of its stream, and is closed and sent the whole board again, over and over.

## What Changes

- A room nobody has joined yet does not give way for the first 60 seconds after it was made.
  When every room is in use or was made in the last minute without anyone joining, a new room
  gets status 503.
- At the limit, rooms nobody ever joined give way first, the oldest first; only then rooms
  people used, the one empty longest first.
- The server holds at most 10 rooms nobody has joined yet. A new room beyond them takes the
  place of the oldest of them once it is past its minute, or gets 503. A loop that only makes
  rooms then pushes out at most 10 rooms people used, and after that only its own.
- While a stream is still taking its welcome, and until it has caught up below 8 MB again,
  its bound is the larger of 8 MB and the size of the welcome.
- README says that a script which joins and leaves rooms can still empty a server, and that
  only access control at a proxy stops it (ADR-6HK9Y3J5 keeps accounts out).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `server`: "A limit on the number of rooms" points to the new requirement "Which room gives
  way" (the minute of protection, the order, the cap of 10); "A stream that does not keep up
  is closed" points to the new requirement "A slow line and a large board".

## Impact

`server/malzeit_server/rooms.py` (`Room`, `Stream`, `Rooms._evict`), `server/malzeit_server/handler.py`
only if the stream needs to learn that the welcome was written, the server tests, `README.md`,
a new decision record that amends ADR-6HPJB6KJ. No change to the browser or the messages.
