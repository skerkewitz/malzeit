# Tasks

## 1. Engine

- [x] 1.1 `dragged.ts` holds what a move and a resize make of the objects, used by the Select tool; verified by the existing tests of the tool
- [x] 1.2 `place.ts` gives the place of a selection and the change for a typed value; verified by `web/tests/place.test.ts`

## 2. Inspector

- [x] 2.1 The four fields and the lock, in place of the checkbox and the group Size; verified by `web/e2e/place-fields.spec.ts` with a test for each scenario
- [x] 2.2 The fields follow a drag of somebody else in the room; verified by `web/e2e/place-fields-room.spec.ts`
- [x] 2.3 Pictures of a shape, an object in a frame, a mixed selection and a locked object looked at against `docs/ui-philosophy.md`

## 3. Documents

- [x] 3.1 A new decision record; verified by `python3 dev/check_adr.py`
- [x] 3.2 `README.md`, `docs/ui-philosophy.md` and `docs/glossary.md` in step, `docs/pictures/page.png` made again
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
