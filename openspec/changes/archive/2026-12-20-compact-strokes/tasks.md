# Tasks

## 1. Compact strokes

- [x] 1.1 Add `web/src/engine/strokes.ts` (round to the tenth, encode, decode with limits) and verify with `tests/strokes.test.ts`
- [x] 1.2 Keep stroke points on the tenth in the pen and in `transform`, and verify that move, resize and freehand browser tests pass

## 2. File format version 4

- [x] 2.1 Write every board in version 4 with compact strokes (`boardData`, `storedForm`, `storedObject`), remove `oldestForm` and `isPlain`, and verify with `tests/format.test.ts` and `tests/clipboard.test.ts`
- [x] 2.2 Read versions 1 to 4 with the migration step (shapes, points to the tenth, text from version 4) and verify with format tests that refuse a list in version 4 and broken text
- [x] 2.3 Add `expectedObjects`'s step for points in `tests/fixtures/old-versions.ts`, keep the format-3 develop fixtures as `develop-09d7d29`, make the `develop` fixtures of version 4, update `tests/fixtures/README.md`, and verify `tests/old-versions.test.ts` and `e2e/old-versions.spec.ts`
- [x] 2.4 Keep the browser's copy in version 4 (`storage.ts`) and verify with `e2e/storage.spec.ts` and the kept fixtures of every version
- [x] 2.5 Update the browser tests of files and images to the newest format and verify `e2e/files.spec.ts` and `e2e/images.spec.ts`

## 3. Rooms

- [x] 3.1 Send strokes compact in changes, the last batch, work in progress and room creation, read both forms from the room, and verify with `tests/session.test.ts` and `tests/convergence.test.ts`
- [x] 3.2 Pin in `server/tests/test_rooms.py` that the server passes compact points on as sent, and update `e2e/load.spec.ts` to send boards as a browser does; verify with the server tests

## 4. Benchmark and size

- [x] 4.1 Add `e2e/boards.ts` and `e2e/benchmark.spec.ts`, document them in `web/CLAUDE.md` and `README.md`, and verify by running the benchmark on develop and on this change
- [x] 4.2 Add `tests/big-board.test.ts` for the sizes the specs promise for nine dense screens, and verify it passes

## 5. Records and docs

- [x] 5.1 Write ADR-6HRH9JCS and ADR-6HRH9KN6, update the statuses in `docs/ADR.md`, and verify with `python3 dev/check_adr.py`
- [x] 5.2 Bring `README.md` in step (file format, room requests) and verify no text still promises files for malzeit 0.1.0
- [x] 5.3 Run `python3 dev/verify.py` and verify every step passes

## Workflow follow-up

- Archive the change in the same pull request.
