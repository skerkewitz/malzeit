# Tasks

## 1. Fields

- [x] 1.1 `typedField.ts`, used by the width, text size, text width, corners, name and grids of a frame, name and description of an image, the diagram's source and the room's links; verified by `web/e2e/typed-fields.spec.ts` with a test for each scenario of the two new requirements in `inspector`
- [x] 1.2 A typed width is taken also when it is the one from before the last drag; verified by a test in the same file

## 2. Mind map

- [x] 2.1 Escape keeps the name of a node, and the line at the bottom says so; verified by the changed scenarios in `web/e2e/mindmap.spec.ts`

## 3. Documents

- [x] 3.1 A decision record; verified by `python3 dev/check_adr.py`
- [x] 3.2 `README.md` and `docs/ui-philosophy.md` in step
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
