# Tasks

## 1. Fonts

- [x] 1.1 The cut fonts with their licences, and the script that makes them; verified by `python3 dev/verify.py licences zip`
- [x] 1.2 Loading before the layout, and measuring again when they come late; verified by `web/e2e/fonts.spec.ts`

## 2. Engine

- [x] 2.1 The property `font` in the board, files and rooms; verified by `web/tests/fonts.test.ts`, the cases in `testdata/objects/` and `web/e2e/old-versions.spec.ts`
- [x] 2.2 Layout, drawing and the exports; verified by `web/tests/fonts.test.ts` and `web/e2e/fonts.spec.ts`

## 3. Controls

- [x] 3.1 The control in the inspector and the quick bar, and its preview; verified by `web/e2e/fonts.spec.ts` and `web/e2e/fonts-room.spec.ts`

## 4. Agent and documents

- [x] 4.1 The font in the agent's tool; verified by `agent/tests/`
- [x] 4.2 README, `docs/ui-philosophy.md`, `docs/missing-features.md`, `SKILL.md`, ADR-6J02RJ9Y; check with a read-through
- [x] 4.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
