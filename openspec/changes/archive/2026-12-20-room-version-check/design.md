# Design

## Context

See proposal.md for why. What the code does today:

- `drawablePatches` in `web/src/room/session.ts` leaves out an `add` whose object fails the
  file format's check and a `set` whose result fails it; `welcome` leaves out every object
  that fails it. `rooms.py` checks only the shape of a patch and applies it.
- `FORMAT_VERSION` in `web/src/engine/format.ts` is the highest file format version this
  malzeit reads and draws; it is 3 since the shapes change, and 0.2.0 had 2.
- `SseTransport` opens the stream with `client` and `name` in the query. When `EventSource`
  gives up (any refused stream), `whyClosed` posts `{"client":"","messages":[]}` to the room:
  404 makes the state `gone` and the app shows `RoomGoneDialog`; any other answer makes it
  `lost`, and the stream is tried again every two seconds, for ever.
- `RoomSession.send` treats 403 and 404 on a POST as "out of the room for now" and waits for
  the next welcome; any other refusal takes the changes back and says "The server did not
  take your last change".
- `createRoom` in `web/src/ui/room.ts` says "The server has no free room" for 503, that the
  pictures do not fit for 413, and "The server could not start a room." for anything else.
- `Person.applied` holds a person's last 1000 change ids. `_remove` drops the person, and
  their ids with them.

The server stays small and knows add, remove and set only (ADR-6HPH4VR6, ADR-6HPJB6KJ).

## Goals / Non-Goals

**Goals:**

- Two browsers that can draw different things are never in one room.
- A tab opened before this change ends with a dialog it already has, not with "Connection
  lost" for ever.
- A change is applied once even when its sender was out of the room for longer than the
  grace period.

**Non-Goals:**

- A hostile or broken sender. Browsers keep leaving out what they cannot draw, and the server
  keeps what it gets; boards can then differ. The record names this as accepted.
- The server knowing its own app's version, or anything about objects.
- Moving the version into pictures: a picture is named by its hash and the same in every
  version.

## Decisions

### The number is `FORMAT_VERSION`

The browser sends the highest file format version it can draw. It is what decides whether a
browser can draw a room's objects, it already exists, and it changes exactly when a new kind
of object or property comes. The app's own version (0.2.0) changes for other reasons too and
would split rooms for nothing. The transport gets the number from `App.svelte`, so the
transport still knows nothing about boards.

### Where the number travels

`POST /api/rooms` takes `{"objects": [...], "version": 3}`, the event stream takes
`&version=3` in its query, and every batch to `/messages` takes `"version": 3` beside
`client`. The batch carries it because the stream's refusal cannot be read by `EventSource`:
the browser learns why from the POST in `whyClosed`, and that POST must say which version it
is to get the right answer. Carrying it on every batch, not only on the probe, keeps one shape
for all batches and gives a 409 to a browser that was taken out of the room while a POST was
on its way.

### Status 409 and the event `outdated`

409 Conflict says the request is fine but does not fit the state of the room. 426 Upgrade
Required is meant for switching protocols and asks for an `Upgrade` header. 400 would read as
a broken request. The event is `{"type": "outdated", "version": <the room's number>}`. In the
browser both become a new transport state, `outdated`, beside `gone`: the session stops, the
room's copy is written, and `App.svelte` shows `OutdatedDialog.svelte`. The status is a
constant `OUTDATED` in `transport.ts`, used by the transport and by `RoomSession.send`.

### Browsers already in the room are told and closed

When a newer browser joins, the room, under its lock and before the newcomer is added, puts
the `outdated` event on each stream of each person with a lower number, lets the stream close
once that event is written, and removes the person, so the others get `left`. The newcomer's
welcome then lists only people of its version, and no change of the newcomer reaches an older
browser.

Leaving them until they connect again was the other choice. A browser that does not drop its
stream would stay for the whole call, leaving out the newer objects without anyone noticing,
which is what this change is for.

`Stream.end()` drops what waits, so a new `Stream.finish()` marks the stream as ending after
its last event: `get` returns the events that wait and then `None`, and `put` refuses more.
The person's streams are taken from them before `_remove`, so `_remove` does not end them and
drop the event. A browser that does not read at all could hold its request thread in a write
for good, so the room ends each such stream for good after the grace period (`end()` shuts
the connection down); a browser that reads has long had the event by then.

### A page without a version finds every room gone

A tab opened before this change sends no version and knows neither 409 nor `outdated`. What
it can show:

- a refused stream and a probe answered with 404: "The room is gone", with its copy kept and
  an offer to share it as a new room;
- a probe answered with anything else: "Connection lost" and a new try every two seconds, for
  ever;
- a refused POST: 403 and 404 wait quietly, anything else takes the change back with a
  message.

So the stream and the messages of a page without a version get 404. The old tab shows the
dialog for a room that is gone, which is also what happened: such a tab only meets this
server after a restart, and a restart ends every room. If the user then clicks "Share the
copy", the new room is refused with 409 and the tab says "The server could not start a
room." That message is vague, but it is the honest one among those 0.2.0 has: 503 would say
the server is full, 413 that the pictures do not fit. Accepting the room would put the old
tab in a room that newer colleagues join, where it is taken out again and finds that room
"gone" while the others are still in it.

Treating a missing version as 0 everywhere was simpler, but it gives the old tab's probe a
409, and the old tab would show "Connection lost" for ever.

### A higher number than the server's own app is accepted

The server does not know which version its own app draws, and learning it would mean reading
it out of the build or writing the number twice. A higher number can only come from a tab
loaded from a newer malzeit, which means the server was rolled back. That tab can then make a
room that colleagues with the server's app cannot join; each of them sees the dialog, and a
reload does not help them. Whoever has the newer tab reloads it, and the room works. This
case needs a rollback while tabs are open, and the record names it.

### Versions in the room

`Room.version` is set by `Rooms.create` and raised in `join`. `Person.version` is the number
sent when the person joined. A version is valid when it is an `int` (not a `bool`)
from 1 to 2,147,483,647, or in the query a string of at most ten digits in that range;
anything else is a 400. `check_version` returns `None` for a missing one.

### Change ids outlive the person

When `_remove` takes a person out, their `applied` deque moves into `Room.departed`, an
ordered dictionary by client id. A person who joins again under the same client id gets their
deque back, so the welcome lists the change ids the room applied for them and `_change`
ignores those ids if they come again. The deques of everyone who left hold at most
`REMEMBERED_DEPARTED = 10_000` ids together; above that the one who left first is forgotten.

The bound is a count over the room, not a time and not the room's life. A count per person
alone has no bound in people: a page that is reloaded gets a new client id, and a stranger can
make up client ids. A time would forget the ids of a laptop that sleeps through the night in a
room where the call goes on. An id is about 80 bytes in Python (measured with `tracemalloc`
for ids of the form `<24 hex digits>-<n>`), so 10,000 of them are under 1 MB per room and
under 100 MB for a server at its 100 rooms. Next to the 120 MB a room may hold in board and
pictures this is small, and it covers ten people who each made the 1000 changes the room
already remembers per person.

### The fake server of the convergence test

`FakeRoom` in `web/tests/convergence.test.ts` is `Room` method for method; it gets the
version check, `outdated`, `finish` and the departed ids, and its `Wire` sends a version. The
step `foreign` takes a version, so the old known-gap test becomes three: an older browser is
taken out before a newer one's change can reach it, an older browser that comes later is
refused, and the accepted case of a foreign sender stays. A hand-written scenario follows the four steps
of the double-applied move.

## Risks / Trade-offs

- [A tab with unsent changes is taken out] → Changes it had not sent are not in the room. Its
  copy keeps them until the reload replaces the copy with the room's board. Taking out
  happens only when a newer malzeit joins, after an upgrade.
- [Rollback with tabs open] → Described above; the record names it and the fix is a reload
  of the newer tab.
- [Every tab opened before the change] → It cannot make a room on the new server until it is
  reloaded; it says "The server could not start a room." This lasts as long as such tabs are
  open.

## Migration Plan

None beyond the release: the server and the app it serves change together. Rooms live in
memory, so an upgrade restarts with no rooms.
