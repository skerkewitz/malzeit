# Tasks

## 1. Server

- [x] 1.1 The messages, which page is asked, the next one after a while, and the limits; verified by `server/tests/test_looks.py`, one test for each scenario
- [x] 1.2 The messages a page sends as shared examples; verified by the runners of `testdata/rooms/messages.json`

## 2. Browser

- [x] 2.1 The picture of a board, a frame or an area; verified by `web/tests/export.test.ts` and `web/e2e/board-picture.spec.ts`
- [x] 2.2 The session answers `draw`; verified by `web/tests/session.test.ts`
- [x] 2.3 The eye and the time in the row of people; verified by `web/e2e/board-picture.spec.ts`

## 3. The agent's tool

- [x] 3.1 `look`; verified by `agent/tests/test_look.py` against a real server
- [x] 3.2 The tool gets a real picture of pen strokes from a real page; verified by `web/e2e/board-picture.spec.ts` and by looking at the picture

## 4. Documents

- [x] 4.1 `SKILL.md`, `README.md`, `docs/missing-features.md`, `docs/vision.md`, `docs/ui-philosophy.md`; verified by a read-through
- [x] 4.2 The decision record; verified by `python3 dev/check_adr.py`
- [x] 4.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
