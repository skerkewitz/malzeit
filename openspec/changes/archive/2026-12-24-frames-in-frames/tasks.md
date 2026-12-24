# Tasks

## 1. What a frame holds

- [x] 1.1 Resolve the frames, joining, leaving, and the commands through all levels; verified by `web/tests/nested-frames.test.ts` and `web/tests/frame-cases.test.ts`
- [x] 1.2 The drawing order with layers, hit tests and the preview while dragging; verified by the same tests and `web/e2e/nested-frames.spec.ts`
- [x] 1.3 Titles of inner frames on the board, in exports and at the pointer; verified by `web/e2e/nested-frames.spec.ts`

## 2. Files and conversions

- [x] 2.1 Format 19 with fixtures of its own; verified by `web/tests/old-versions.test.ts` and `web/e2e/old-versions.spec.ts`
- [x] 2.2 Subgraphs in subgraphs in both directions; verified by `web/e2e/flowchart.spec.ts` and `web/e2e/shapes-to-mermaid.spec.ts`

## 3. Agent

- [x] 3.1 The tool, `objects.json` and `SKILL.md`; verified by `agent/tests/` and `web/e2e/room-agent.spec.ts`

## 4. Documents and checks

- [x] 4.1 README, `docs/vision.md`, `docs/missing-features.md`, ADR-6J0YKWCT; check with a read-through
- [x] 4.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
