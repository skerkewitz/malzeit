# Tasks

## 1. The gradient

- [x] 1.1 Its property in format 20, with cases for the agent's tool; verified by `web/tests/object-cases.test.ts` and `agent/tests/`
- [x] 1.2 Drawing on the board, on the overview map and in both exports; verified by `web/tests/gradient.test.ts` and `web/e2e/gradients.spec.ts`
- [x] 1.3 The inspector, new shapes and copied styles; verified by `web/tests/gradient.test.ts` and `web/e2e/gradients.spec.ts`
- [x] 1.4 The handles, also on a turned shape; verified by `web/tests/gradient.test.ts` and `web/e2e/gradients.spec.ts`
- [x] 1.5 Two people and an agent in a room; verified by `web/e2e/gradients-room.spec.ts`

## 2. Documents, old versions and speed

- [x] 2.1 A board of this version among the old ones; verified by `web/tests/old-versions.test.ts` and `web/e2e/old-versions.spec.ts`
- [x] 2.2 500 gradients in view measured against 500 plain fills
- [x] 2.3 The decision record, `README.md`, `docs/` and `agent/malzeit-room/SKILL.md`; check with a read-through
- [x] 2.4 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
