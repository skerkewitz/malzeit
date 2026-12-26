# Tasks

## 1. Engine

- [x] 1.1 The entry, its checks and its limits; verified by `web/tests/about.test.ts` with the cases of `testdata/objects/about.json`
- [x] 1.2 Change, undo, room and replacing a board; verified by `web/tests/about.test.ts` and a case in `testdata/rooms/changes/patches.json`
- [x] 1.3 Format version 21 and the place in the file; verified by `web/tests/about.test.ts` and `web/tests/format.test.ts`
- [x] 1.4 A saved board of this version among the fixtures; verified by `web/tests/old-versions.test.ts`

## 2. Page

- [x] 2.1 The dialog and its item in the main menu; verified by `web/e2e/about.spec.ts`
- [x] 2.2 Save asks for the description; verified by `web/e2e/about.spec.ts`
- [x] 2.3 In a room; verified by `web/e2e/about-room.spec.ts`
- [x] 2.4 One helper that answers the dialog in the tests that save; verified by the whole browser suite

## 3. The agent's tool

- [x] 3.1 Read and set both; verified by `agent/tests/test_about.py` and `agent/tests/test_room.py`
- [x] 3.2 `SKILL.md`: the change, and how to search files; verified by the test of its examples and a search over real files

## 4. Documents

- [x] 4.1 Decision record, glossary, `docs/ui-philosophy.md`, `docs/missing-features.md`, the guide's page about saving
- [x] 4.2 Every check of `dev/verify.py` passes
