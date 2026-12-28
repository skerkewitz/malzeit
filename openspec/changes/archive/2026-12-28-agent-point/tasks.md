# Tasks

## 1. The agent's tool

- [x] 1.1 Geometry and time of a leg; verified by `agent/tests/test_pointing.py`, without a room
- [x] 1.2 The command `point`, its answer and its end; verified by `agent/tests/test_pointing.py` against a real server, one test for each scenario
- [x] 1.3 A real page shows the pointer and the trail and is left without them; verified by `web/e2e/agent-pointing.spec.ts`

## 2. Documents

- [x] 2.1 `SKILL.md`, `README.md`, `docs/missing-features.md`, `docs/vision.md`; verified by a read-through
- [x] 2.2 The decision record; verified by `python3 dev/check_adr.py`
- [x] 2.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
