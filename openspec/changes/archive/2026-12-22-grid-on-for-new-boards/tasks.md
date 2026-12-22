# Tasks

## 1. A new board with the grid on

- [x] 1.1 Add `newBoard()` to `web/src/engine/grid.ts` and export it; verify with a unit test that it holds only the grid entry, on at 20, and that a board loaded from it has no objects and nothing to undo
- [x] 1.2 Load `newBoard()` in `App.svelte` on the first start without a kept board, for New board, for the own board when nothing is kept, and for New room; verify with `npm run check`
- [x] 1.3 Rewrite the browser tests of the changed scenarios in `web/e2e/align-snap.spec.ts` and add those of the new ones; verify with `python3 dev/check_scenarios.py --check`
- [x] 1.4 Start the browser tests on a board kept without a grid (`e2e/fixtures.ts`, `e2e/room.ts`), so those that draw at exact places still test what they mean to, with an option `freshBrowser` for the tests of a new board; verify with `npm run e2e`

## 2. Records and documents

- [x] 2.1 Write the decision record that amends ADR-6HTW09ZS with `python3 dev/new_adr.py` and set the old record's status; verify with `python3 dev/check_adr.py`
- [x] 2.2 Bring `README.md` in step, where it says G shows the grid; verify by grep for the grid in `README.md` and `docs/` (no control moved, no feature or scope changed)

## 3. Integration

- [x] 3.1 Run `python3 dev/verify.py` and verify it passes

## Workflow follow-up

- Archive the change in the same pull request.
