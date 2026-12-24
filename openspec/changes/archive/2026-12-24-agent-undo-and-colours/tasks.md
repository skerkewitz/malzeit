# Tasks

## 1. Undo

- [x] 1.1 `undo` keeps an added object that somebody else changed or used and says why; verified by `UndoOfWhatOthersTouchedTest` in `agent/tests/test_board.py`, `agent/tests/test_room.py` and two tests in `web/e2e/room-agent.spec.ts`
- [x] 1.2 The agent's own later changes do not count, and what undo puts back stays somebody else's; verified by the same class

## 2. Colours

- [x] 2.1 Every colour takes every name its message lists; verified by `agent/tests/test_objects.py` and `PrepareTest` in `agent/tests/test_board.py`

## 3. Documents

- [x] 3.1 Bring `SKILL.md` and `README.md` in step and write ADR-6J3C6DPN; check with `python3 dev/check_adr.py` and a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
