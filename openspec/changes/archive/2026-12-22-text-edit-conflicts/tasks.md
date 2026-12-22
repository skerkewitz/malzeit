# Tasks

## 1. Who is writing

- [x] 1.1 Server: check `editing` in a presence message (an id or null, may be missing) and pass it on; cases in `testdata/rooms/messages.json` and a test in `server/tests/test_rooms.py` that it reaches the others
- [x] 1.2 Session and engine: send the id being written with the pointer, keep each other person's `editing`, hand it to the engine; unit test in `web/tests/session.test.ts`
- [x] 1.3 Engine: draw the others' outlines with name labels on the live layer; browser test "Anna sees Stefan writing; Stefan finishes"

## 2. A text changed while it is open, and the question

- [x] 2.1 Session: hand the engine the names of the people whose changes touched which objects, with the board; unit test
- [x] 2.2 Writers (note, shape text, text): keep the base text, compare after each board from the room, show "<name> changed this text" in the field; on finishing, record all but the text on a conflict and hand the conflict over
- [x] 2.3 Engine: `onTextConflict` and `resolveText` (mine, theirs, both); unit tests for the three answers and for a deleted object
- [x] 2.4 UI: the dialog, Escape keeps both; browser tests for the five scenarios of shared-board

## 3. Records and documents

- [x] 3.1 New decision record with `python3 dev/new_adr.py`: text conflicts are noticed and asked about, without CRDT or locks; `python3 dev/check_adr.py` passes
- [x] 3.2 Bring `docs/ui-philosophy.md`, `docs/missing-features.md` and `README.md` in step where they describe this
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
