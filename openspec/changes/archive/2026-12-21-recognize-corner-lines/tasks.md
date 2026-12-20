# Tasks

## 1. Recognition

- [x] 1.1 `cornered()` in `recognize.ts` with the order of design.md and the settings `maxCorners`, `minRun`, `minTurn` in the tuning panel; tests in `tests/recognize.test.ts` for an L, a U, a zigzag, a sloppy open box, a tilted box, a triangle, and for handwriting, a hook, a curved run and too many corners staying strokes
- [x] 1.2 `shapeObject` makes a connector with control points; `headEnd` goes by the end segments; Tidy up pairs a V with a line; tests in `tests/tidy.test.ts` and `tests/recognize.test.ts`

## 2. Browser tests and docs

- [x] 2.1 Browser tests named after the scenarios in `e2e/recognition.spec.ts`; `python3 dev/check_scenarios.py --check` passes after archiving
- [x] 2.2 `docs/missing-features.md` and `README.md` name lines with corners
- [x] 2.3 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request (`openspec-archive-change`).
