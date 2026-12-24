# Tasks

## 1. Places

- [x] 1.1 A patch with `"relative": true` counts from the frame; verified by `RelativeTest` in `agent/tests/test_frames.py`
- [x] 1.2 A moved frame takes along what it holds, and undo takes it back; verified by `MoveTest` in `agent/tests/test_frames.py`
- [x] 1.3 `read --relative` gives places that go back unchanged; verified by `RelativeTest` and `agent/tests/test_room.py`

## 2. Documents

- [x] 2.1 Bring `SKILL.md`, `README.md` and `docs/missing-features.md` in step and write ADR-6J13PW9N; check with `python3 dev/check_adr.py` and a read-through
- [x] 2.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
