# Tasks

## 1. Giving up

- [x] 1.1 Escape gives up the drag of every tool, and the engine restores the board, the selection and the view; verified by `web/e2e/giving-up.spec.ts`
- [x] 1.2 The pen drops its stroke and the eraser brings back what it took; verified by `web/tests/pen.test.ts`, `web/tests/eraser.test.ts` and `web/e2e/giving-up.spec.ts`
- [x] 1.3 Cropping and an edited source keep what they changed before the drag; verified by `web/tests/board.test.ts` and `web/e2e/giving-up.spec.ts`
- [x] 1.4 In a room; verified by `web/e2e/giving-up-room.spec.ts`

## 2. The line with the keys

- [x] 2.1 It names Escape during a drag; verified by `web/tests/key-hints.test.ts` and `web/e2e/key-hints.spec.ts`

## 3. Documents

- [x] 3.1 The decision record, `README.md` and `docs/ui-philosophy.md`; check with a read-through
- [x] 3.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
