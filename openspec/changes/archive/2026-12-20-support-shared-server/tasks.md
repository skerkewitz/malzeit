# Tasks

## 1. Empty rooms expire

- [x] 1.1 Give `Rooms` a clock and an expiry time, and `Room` the time since when it is empty (design, "A room knows since when it is empty"); remove expired rooms in `Rooms.get`, `Rooms.create` and a new `Rooms.sweep`, under the room's lock with a `closed` flag that `join`, `handle`, `put_picture` and `picture` check (design, "Removing a room and joining it cannot cross"); verify with `unittest` tests on a clock the test moves for "A day after the call", "Back in time", "A room nobody joined", "A long call", a room removed between lookup and join, and "Empty room" still passing
- [x] 1.2 Call `Rooms.sweep()` once a minute from `AppServer.service_actions`; verify with a test that an expired room nobody asks for leaves the memory of a serving server, with the interval and the clock set by the test
- [x] 1.3 Add `--empty-room-hours` to `cli.py`, refusing 0 and below; verify with tests that the option reaches `Rooms`, that the default is 24 hours, and "Another time"

## 2. A limit on the number of rooms

- [x] 2.1 Give `Rooms` a room limit: at the limit `create` removes the room that has been empty longest, or raises `MessageError` with status 503 when none is empty; add `--max-rooms` to `cli.py`, refusing 0 and below; verify with `unittest` tests for "An empty room gives way", "The longest empty room goes first" and "Every room in use" (in memory and over HTTP, where both rooms go on), that the option reaches `Rooms`, and that the default is 100
- [x] 2.2 Let `createRoom` in `web/src/ui/room.ts` report the status, and show the message for a server without a free room in `App.svelte`; verify with a browser test on a server of its own started with `--max-rooms 1` for "Share on a full server" and "A room becomes free"
- [x] 2.3 Reword `RoomGoneDialog.svelte` so that it also fits a room that expired; verify with a browser test on a server of its own with a short `--empty-room-hours` for "Room expired", against the real server and without a faked answer

## 3. A stream that does not keep up is closed

- [x] 3.1 Replace the queue of a stream with a `Stream` that counts the characters waiting, does not count the `welcome`, and refuses an event above its bound; on a refusal `Room` takes the stream from the person and starts the grace period (design, "A closed stream is taken from the room at once"); verify with `unittest` tests for "A browser that stops reading", "Connect again" (the new `welcome` has the board with what was drawn meanwhile and the ids of the changes applied), "Never back", a `welcome` larger than the bound, and that the largest request fits behind another under the default
- [x] 3.2 Let the handler register a function that shuts the connection down when its stream ends; verify with a test over HTTP that opens a stream on a raw socket, does not read, sends events until the server closes the stream, sees the connection end and the request thread finish, and gets the whole board on a new stream
- [x] 3.3 Add `web/e2e/small_server.py` and a browser test for "The server closes the stream": two pages on a server with a small bound, one change larger than the bound, then both pages connected again with the same board, a stroke drawn meanwhile included; verify that the test passes and that the pages log no error

## 4. Documents and the decision record

- [x] 4.1 Add the section on running malzeit as a shared server to `README.md`: the command, an example systemd unit, what expires and when, the two options, what a reverse proxy has to do, the limit of five room tabs per browser, and that boards not shared stay in the browser; bring the paragraph on how long a room lives and the table of requests (503) in step; verify the unit with `systemd-analyze verify` where it is installed, that the server logs to the journal and stops cleanly as a transient service, and that no request leaves the browser for a board that is not shared by reading `web/src` for `fetch`, `EventSource` and `sendBeacon`
- [x] 4.2 Write the decision record with `python3 dev/new_adr.py` (design, "A decision record") and mark ADR-6HM066BZ as amended by it in `docs/ADR.md`; update `docs/vision.md` where it says how malzeit is run and how long a room lives, leaving its open question; correct the line on how long a room lives in `openspec/config.yaml`; `CLAUDE.md` says nothing about that and is left to the owner; verify with `python3 dev/check_adr.py`
- [x] 4.3 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
- The owner tests whether colleagues can reach a laptop; the open question in `docs/vision.md` stays until then.
