# Tasks

## 1. Ticks on the board

- [x] 1.1 `web/src/engine/ticks.ts`: find, set and derive ticks; verified by `web/tests/ticks.test.ts`
- [x] 1.2 `Board.tick`, and undo and redo that change one box; verified by `web/tests/board.test.ts`
- [x] 1.3 The box under a point in `web/src/engine/richText.ts`; verified by `web/tests/richText.test.ts`

## 2. The gesture

- [x] 2.1 Ctrl+click and hover on a box in the Select tool; verified by `web/tests/select.test.ts` and the browser tests of "Ticking a box"
- [x] 2.2 The tooltip in `App.svelte`; verified by the browser test of "The tooltip of a box"

## 3. Rooms

- [x] 3.1 Pending ticks on a colleague's text in `web/src/room/session.ts`; verified by `web/tests/session.test.ts`, `web/tests/convergence.test.ts` and the browser tests of the room's scenarios

## 4. Records and documents

- [x] 4.1 Decision record for the gesture and the rule; `python3 dev/check_adr.py` passes
- [x] 4.2 Bring `README.md`, `docs/missing-features.md` and `docs/ui-philosophy.md` in step; check with a read-through
- [x] 4.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
