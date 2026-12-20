# Tasks

## 1. Place stuck ends from the board

- [x] 1.1 Add `placeBoundEnds` to `web/src/engine/connectors.ts`, which puts every bound end on its target in place and ignores bindings to missing objects; checked by the tests in `web/tests/connectors.test.ts`
- [x] 1.2 Let `Board` run a derive function on the shared board after record, undo, redo, receive and replace, and pass `placeBoundEnds` from `engine.ts`; checked by `npm test`

## 2. Tests

- [x] 2.1 Tests for the race and the undo with two boards and the room's rules, failing without 1.2 (`web/tests/connectors.test.ts`, "bound ends in a room")
- [x] 2.2 Shared cases in `testdata/rooms/changes/bindings.json` with `drawn_after`, and the browser runner placing bound ends; checked by `web/tests/shared-cases.test.ts` and `server/tests/test_shared_cases.py`
- [x] 2.3 `python3 dev/verify.py` passes, browser tests included

## Workflow follow-up

- Archive this change in the same pull request.
