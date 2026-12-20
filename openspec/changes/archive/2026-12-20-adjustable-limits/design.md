## Context

The limits are module constants in `server/malzeit_server/rooms.py`: `check_message` refuses a
change of more than `MAX_PATCHES` patches before the room's lock is taken, `Room._change` a change
after which the board would hold more than `MAX_OBJECTS` objects, and `Rooms.create` a new room
above `MAX_OBJECTS`. `--max-rooms` reaches `Rooms` through `cli.start`. The browser has no copy of
the numbers; `RoomSession` takes a change back when the server answers 413 and the app shows
"The board in this room is full".

## Goals / Non-Goals

**Goals:** the numbers come from the command line; the browser in a room checks against the
numbers of its server, so that both sides agree.

**Non-Goals:** a config file; options for the byte limits (20 MB board, 4 MB request), which stay
constants; a check in the browser before a board is shared as a new room.

## Decisions

- **The limits travel in the welcome**, as `"limits": {"objects": n, "patches": m}`. The welcome
  is the first message of every join and of every reconnect, so a browser always has the numbers
  of the server it talks to, also after that server restarted with other options. A separate
  request (`GET /api/limits`) would add an endpoint and a request to every join for no gain; the
  message stays JSON and independent of the transport (ADR-6HPH4VR6).
- **`Rooms` holds the limits and gives them to each `Room`.** `check_message` takes the patch
  limit as an argument, so a batch is still checked whole before the lock.
- **The browser counts the board it shows**: the room's board with the user's pending changes,
  the new one included, as `RoomSession` builds it. That is the board the server will apply the
  change to, unless someone else's change arrives first; then the server decides, as before.
  Objects malzeit cannot draw are not on that board, so the browser may count fewer than the
  server and send a change the server refuses; the 413 path stays for that.
- **A change over the limits is taken back at once** with the same `refused(413)` the server's
  answer gives, so the user sees the same message either way, and the change is never sent. The
  changes before it stay pending.
- **Values.** A whole number from 1 to 2^53 − 1, refused by argparse otherwise. The upper bound is
  the largest whole number a browser reads exactly; the server already refuses larger numbers in
  requests. Within that range nothing else is refused: with a very large value the byte limits
  decide how large a board and a change get (a change of 4 MB holds about 200,000 removes); with 1,
  a room holds one object and Share refuses a larger board with 413.
- **Fallback.** Until a welcome names limits, or when it names none or values that are not whole
  numbers from 1, the browser uses 20,000 and 20,000, today's numbers. A welcome always comes
  before anything is sent, so the fallback matters only for a welcome from another server.
- **Shared cases.** A case in `testdata/rooms/changes/` may hold `"limits": {"objects": n,
  "patches": m}`; the server runner makes its room with them, the browser runner runs the
  browser's check with them (or the defaults) and compares its verdict with `refused: 413`.

## Risks / Trade-offs

- [A raised patch limit lets one request cost more] → the 4 MB request limit still bounds a
  request, and a change costs about as much as its patches (#36). The README says so.
- [The browser's count differs from the server's when others change the board at the same time
  or the board holds objects malzeit cannot draw] → the server stays the judge; its 413 is handled
  as before.
