# Proposal

## Why

Two versions of malzeit in one room end with different boards. Each browser leaves out a
change whose result it cannot draw, and a browser that joins later leaves out every object it
cannot draw, while the server keeps what it was sent. The people already in the room keep an
object in its last state they could draw, and someone who joins later does not have it at
all. Since file format version 3 (shapes), a tab of malzeit 0.2.0 cannot draw what a newer
tab makes, and a shared server that is upgraded while tabs are open (ADR-6HPJB6KJ) makes such
a meeting likely.

The random convergence test (pull request #31) found a second way to end with different
boards: the server forgets a person's applied change ids when the grace period after they
leave ends, so a change their browser sends again after a longer drop is applied twice, and
an old move can overwrite a newer one.

## What Changes

- Each browser tells the server the highest file format version it can draw, a whole number,
  when it creates a room, when it joins or connects again, and with each batch of messages.
- The room remembers the highest number it has seen. A browser with a lower number is refused
  with status 409. A browser that joins with a higher number raises the room's number; the
  browsers below it get an `outdated` event, their streams close, and they are out of the
  room at once.
- A browser that is refused or told so shows a dialog in plain words: the room uses a newer
  malzeit, and a button reloads the page. Its copy of the board stays in the browser, as when
  a room is gone. The server serves the newest app, so the reload fixes it.
- A page that sends no version, which is every tab opened before this change, finds every
  room gone (404) and cannot make a new one (409). A tab of 0.2.0 then shows the dialog it
  already has for a room that is gone.
- The server compares numbers only and learns nothing about board objects.
- The server remembers the change ids of a person who left, so a change sent again after a
  long drop is still applied once. The ids of everyone who left a room are kept up to 10,000
  per room, the oldest departure forgotten first.
- A decision record for the version check, with the alternatives the owner rejected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: a room's malzeit version and what the server does with lower, higher and missing
  numbers; a change is applied once also after its sender was out of the room.
- `rooms`: what a browser shows when its room uses a newer malzeit.
- `shared-board`: everyone in a room runs the same version, so every board can draw every
  object; a sender that is not malzeit is outside this promise.

## Impact

- `server/malzeit_server/rooms.py` and `handler.py`: the version on create, join and
  messages, the `outdated` event, a stream that closes after its last event, and the ids of
  people who left.
- `web/src/room/transport.ts`, `session.ts`, `web/src/ui/room.ts`, `App.svelte` and a new
  dialog component: sending the version, the new state `outdated`, the dialog.
- `server/tests/`, `web/tests/session.test.ts`, `web/tests/convergence.test.ts` (its fake
  server in step with `rooms.py`), and a browser test.
- `README.md` (the room interface and what a joiner sends), `docs/ui-philosophy.md` if it
  lists the dialogs, `docs/ADR.md` with a new record.
- The room interface changes: the three requests carry `version`, and a request without one
  is refused. No new dependency.
