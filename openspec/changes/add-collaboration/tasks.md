# Tasks

## 1. Prototype: how live it feels

- [x] 1.1 Build a throwaway prototype on a branch-local page (not shipped): a room in the Python server with the event stream and the message POST, two browsers drawing strokes and moving notes with work in progress and pointers sent at adjustable intervals (16, 33, 50, 100 ms) over SSE and POST; verify by running it with two browser windows on one machine and two machines on the network
- [x] 1.2 The owner tries the prototype and picks the intervals for batches, work in progress and pointers; record the chosen values and anything that felt wrong in `design.md`, and delete the prototype

## 2. Changes as patches and per-person undo, without a room

- [x] 2.1 Add `engine/patch.ts`: patches (`add` with index, `remove`, `set` with only the changed properties), turning an operation into patches, applying patches to a board (a `set` on a missing id and an `add` of an existing id dropped), and the inverse patches of a step computed from the board before it; verify with Vitest tests for a move and a recolour giving `set` patches on different properties, a batch with connector follow-ups, and the inverse of each kind
- [x] 2.2 Move `Board`'s undo and redo onto inverse patches: undo drops the parts whose object is gone, does nothing when nothing is left, and recaptures the redo entry from the board at the time of the undo; verify that every existing undo test in Vitest and the browser suite still passes, and with Vitest tests for "Undo a move after a colleague's change" and "The object is gone" applied on a board changed from outside the history
- [x] 2.3 Add the engine API for a room: a listener for the user's own changes as patches, applying remote changes without touching the history, a listener for view changes made by the user's own pan and zoom, and a way to end the gesture or close the text field when an object being worked on is deleted; verify with Vitest tests and with `web/tests/engine-boundary.test.ts` still passing

## 3. The server's rooms

- [x] 3.1 Add `server/malzeit_server/rooms.py`: rooms keyed by `uuid4`, the objects in order, the sequence number, applied change ids per client, people with an event queue each, colours distinct for up to eight people, one lock per room, applying a change and numbering it; verify with `unittest` tests for ordering, dropping a `set` on a missing id, ignoring a change id sent twice, colours of nine people, and a room ending when the server object ends ("Empty room", "Restart")
- [x] 3.2 Add the routes to the handler: `GET /r/<uuid>` returning the app's page, `POST /api/rooms`, `GET /api/rooms/<uuid>/events` (welcome, events, a comment line every 15 seconds, 404 for an unknown room, a person gone ten seconds after the stream closes), `POST /api/rooms/<uuid>/messages`, `GET /api/addresses`, the shape checks and the size limits; verify with `unittest` tests that run the server on a free port for "Open a room link", "Broken message", a too large request, two clients receiving each other's changes, and that every other path still serves only the app's files; all on Python 3.9 and the standard library
- [x] 3.3 Describe rooms, the room links and the one-tab-per-person limit of SSE in `README.md`; verify that the routes it names match the server tests

## 4. The room in the browser

- [ ] 4.1 Add `web/src/room/transport.ts` (the transport interface and `SseTransport` with `EventSource` and `fetch`, reconnecting) and `web/src/room/session.ts` (join, the confirmed board and the pending changes, applying incoming changes once per animation frame and the pending ones again on top, objects received checked with the file format's check, resending pending changes after a reconnect); verify with Vitest tests against a fake transport for an own change shown at once and never flickering back, two changes to one property ending in the server's order, a delete winning over a move, and a resend after a drop
- [ ] 4.2 Send and draw work in progress: strokes, shapes being dragged out, objects being moved, resized or erased, dropped on the person's change, an empty message or leaving; texts and notes only when finished; verify with browser tests with two pages for "A stroke in progress", "A note being moved", "Erased while moved" and "Erased while written in"
- [ ] 4.3 Add the Share button, the name dialog (1 to 40 characters, not only spaces, kept under `malzeit.name`), the link dialog with the copy button and the links for colleagues on localhost, joining a room link, and the room's board under `malzeit.room.<uuid>` apart from the own board; verify with browser tests for "Share a board", "Copy the link", "Link for colleagues", "Join a room", "Name remembered", "Two people named alike", "Own board untouched" and "Room copy kept"
- [ ] 4.4 Add the row of people at the top right, the Leave button, the room-gone dialog with sharing the kept copy, and the message when the connection drops; verify with browser tests for "Someone leaves", "Leave", "Server restarted" (a room unknown to the server) and "Short drop" (the event stream cut and restored)
- [ ] 4.5 Use per-person undo in a room and end the history when sharing, joining or leaving; verify with browser tests with two pages for "Only my own stroke", "Undo erasing a colleague's stroke", "Others do not end my redo", "Undo a move after a colleague's change", "The object is gone" and "Join a room" (undo-history)
- [ ] 4.6 Open a file in a room: always ask, replace for everyone as one undoable step, saving unchanged; verify with browser tests for "Replace for everyone", "Cancel in a room" and "Undo the replaced board"
- [ ] 4.7 Verify that everyone sees the same board: browser tests with two pages for "Two draw at once", "Both drag the same note", "Move and recolour" and "After a busy minute" (both pages drawing, moving and erasing at random for a while, then the same objects, order and properties on both)

## 5. Pointers and following

- [ ] 5.1 Send the pointer in board coordinates and the visible area at the interval from 1.2, and draw the others' pointers on the live layer as a dot in their colour with their name, keeping their size at every zoom; verify with browser tests with two pages for "Pointing at a note" and "Pointer leaves the board", and that the own pointer is not drawn
- [ ] 5.2 Follow a person from the row: fit their visible area into the own canvas, centred, on every update, and stop on own pan or zoom, clicking them again, following someone else, or their leaving; verify with browser tests for "Follow Stefan" (with different window sizes) and "Look away"

## 6. Decisions and documents

- [ ] 6.1 Write the decision record that everyone in a room draws at the same time, the server orders all changes, the last value of a property wins, deletion wins and each person undoes only their own changes, with `python3 dev/new_adr.py`; mark ADR-6HK9Y421 superseded by it in `docs/ADR.md`; verify with `python3 dev/check_adr.py`
- [ ] 6.2 Write the decision record that a room's board lives in the server's memory while the server runs, with copies in the browsers; mark ADR-6HKP79KV amended by it in `docs/ADR.md`; verify with `python3 dev/check_adr.py`
- [ ] 6.3 Replace the one-driver hard constraint in `CLAUDE.md` and in the context of `openspec/config.yaml` with the new record; in `docs/vision.md` change the first version's table and the paragraph on one driver, and answer the open questions on handing over control and on a room when the server stops; verify that `grep -rn "driver" CLAUDE.md openspec/config.yaml docs/vision.md README.md` finds no claim of one driver left, and `OPENSPEC_TELEMETRY=0 openspec validate --all --strict` passes

## 7. Eight people and trying it

- [ ] 7.1 Run eight browser pages in one room drawing and moving at the same time for a minute, on a board of 2000 objects, and check that all eight end with the same board, that no page falls behind by more than a second, and how much processor time the server takes; verify as a browser test ("Eight people") and record the numbers in the pull request
- [ ] 7.2 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes
- [ ] 7.3 The owner shares a board, joins from a second machine on the network with colleagues if possible, draws at the same time, uses undo, pointers and following, and restarts the server once; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
