# Tasks

## 1. Engine

- [x] 1.1 The outline with curves, the room for text in it, and `smooth` in the format; verified by `web/tests/curved-polygons.test.ts` and the shared cases
- [x] 1.2 Ends of connectors at a changed outline; verified by `web/tests/curved-polygons.test.ts`
- [x] 1.3 Alt+click on a corner, corners added and removed, handles; verified by `web/tests/curved-polygons.test.ts` and `web/e2e/curved-polygons.spec.ts`
- [x] 1.4 Alt while drawing, with its hint; verified by both

## 2. Page

- [x] 2.1 Sharp and Smooth in the inspector, the tooltip of a corner, Alt in the keyboard shortcuts; verified by `web/e2e/curved-polygons.spec.ts`

## 3. Files, rooms and the agent's tool

- [x] 3.1 A fixture of version 20 with a smooth corner; verified by `web/tests/old-versions.test.ts`
- [x] 3.2 Rooms; verified by `web/tests/convergence.test.ts` and `web/e2e/curved-polygons-room.spec.ts`
- [x] 3.3 The tool knows smooth corners; verified by `agent/tests/` and the shared cases

## 4. Documents

- [x] 4.1 Decision record, README, vision, missing features, glossary, UI philosophy and SKILL.md in step
- [ ] 4.2 Every check of `dev/verify.py` passes
