## 1. Server

- [x] 1.1 `Rooms` and `Room` take `max_objects` and `max_patches` (defaults 20,000); `check_message` takes the patch limit; the welcome carries `limits`. Verify: new tests in `server/tests/test_rooms.py` for other limits and the welcome.
- [x] 1.2 `--max-objects` and `--max-patches` in `server/malzeit_server/cli.py`, whole numbers from 1 to 2^53 − 1, passed to `Rooms`; usage line in `server/run.py`. Verify: `server/tests/test_server.py` checks defaults, set values and refused values.

## 2. Browser

- [x] 2.1 `RoomSession` reads `limits` from the welcome (fallback 20,000 and 20,000) and takes back a change over them with `refused(413)` without sending it. Verify: Vitest cases in `web/tests/` for a refused and an accepted change with welcome limits, and for the fallback.
- [x] 2.2 A browser test against a server started with small limits: the change is taken back with the full-board message and no request carries it. Verify: `npm run e2e`.

## 3. Shared cases

- [x] 3.1 An optional `limits` key per case in `testdata/rooms/changes/`, read by both runners; the browser runner compares the browser's check with `refused: 413`; cases with smaller and larger limits; README of `testdata/rooms/` updated. Verify: both runners pass.

## 4. Docs and checks

- [x] 4.1 `README.md` names the options with the room's other limits. Verify: read.
- [x] 4.2 `python3 dev/verify.py` passes.

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
