# Tasks

## 1. Fixes

- [x] 1.1 Every choice of Line or Arrow sets the heads; verified by the scenario "Choosing Arrow again" in `web/e2e/shapes.spec.ts`
- [x] 1.2 The nearest handle of a connector is taken; verified by unit tests in `web/tests/select.test.ts` and the scenario "The start of a short arrow"
- [x] 1.3 A drag on a text at an end does not bend the connector, and the pointer shows it; verified by unit tests for straight, curved and elbow, and by the scenarios of "A drag on a text at an end"

## 2. Ticks on connectors

- [x] 2.1 A tick names its text, for undo and for changes that cross in a room; verified by unit tests in `ticks`, `board` and `convergence`
- [x] 2.2 Ctrl+click ticks in all three texts, not on a locked connector; verified by the scenarios in `web/e2e/connector-text.spec.ts`

## 3. Documents

- [x] 3.1 A new decision record; verified by `python3 dev/check_adr.py`
- [x] 3.2 `README.md` and `docs/missing-features.md` in step; `agent/malzeit-room/SKILL.md` says nothing about ticking and stays
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
