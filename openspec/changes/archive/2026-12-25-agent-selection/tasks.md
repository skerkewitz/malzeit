# Tasks

## 1. Server

- [x] 1.1 The messages, the one page that is asked, and the shared limits; verified by `server/tests/test_looks.py`, one test for each scenario
- [x] 1.2 The messages a page sends as shared examples; verified by the runners of `testdata/rooms/messages.json`

## 2. Browser

- [x] 2.1 The session answers `tell`; verified by `web/tests/session.test.ts`
- [x] 2.2 The eye and the time for the person asked, and nothing for the others; verified by `web/e2e/agent-selection.spec.ts`

## 3. The agent's tool

- [x] 3.1 `selection`; verified by `agent/tests/test_selection.py` against a real server
- [x] 3.2 The tool gets the selection of a real page; verified by `web/e2e/agent-selection.spec.ts`

## 4. Documents

- [x] 4.1 `SKILL.md`, `README.md`, `docs/missing-features.md`, `docs/vision.md`, `docs/ui-philosophy.md`; verified by a read-through
- [x] 4.2 The decision record; verified by `python3 dev/check_adr.py`
- [x] 4.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
