# Tasks

## 1. The agent's tool

- [x] 1.1 Reading a picture file: what it is, its size, its bytes without metadata; verified by `agent/tests/test_pictures.py`, without a room
- [x] 1.2 `file` in `add`, the upload, `--try`; verified by `agent/tests/test_pictures.py` against a real server, one test for each scenario

## 2. The browser app

- [x] 2.1 The size of a JPEG that a camera turned; verified by `web/tests/picture.test.ts` and `web/e2e/room-agent.spec.ts`

## 3. Documents

- [x] 3.1 `SKILL.md`, `README.md`, `docs/missing-features.md`; verified by a read-through
- [x] 3.2 The decision record; verified by `python3 dev/check_adr.py`
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
