# Tasks

## 1. Engine

- [x] 1.1 Shapes and texts are `turnable`; verified by `web/tests/rotate.test.ts`
- [x] 1.2 Changes of size keep the own upper left corner; verified by `web/tests/rotate-shapes.test.ts`
- [x] 1.3 Writing upright; verified by `web/e2e/rotate-shapes.spec.ts`
- [x] 1.4 Sides of a text, corners of a polygon, links, boxes and connect dots at an angle; verified by both

## 2. Page

- [x] 2.1 The quick bar keeps clear of the handle of a shape; verified by `web/e2e/rotate-shapes.spec.ts`

## 3. Files and the agent's tool

- [x] 3.1 Boards of version 20 with turned shapes and texts; verified by `web/tests/old-versions.test.ts` with a new fixture
- [x] 3.2 The tool knows the angle; verified by `agent/tests/` and the shared cases

## 4. Documents

- [x] 4.1 Decision record, README, missing features, glossary, UI philosophy and SKILL.md in step
- [x] 4.2 Every check of `dev/verify.py` passes
