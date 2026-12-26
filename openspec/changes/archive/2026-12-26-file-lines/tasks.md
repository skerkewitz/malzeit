# Tasks

## 1. Engine

- [x] 1.1 `fileText` with a line for each object and one order of properties; verified by "the lines of a file" in `web/tests/format.test.ts`
- [x] 1.2 Leave out what opening drops; verified by `web/tests/format.test.ts` and by saving every board of `web/tests/old-versions.test.ts` twice
- [x] 1.3 Clipboard and browser's storage stay on one line; verified by `web/tests/clipboard.test.ts` and `web/e2e/files.spec.ts`

## 2. Page

- [x] 2.1 Save writes the new layout; verified by the scenarios in `web/e2e/files.spec.ts`

## 3. Documents

- [x] 3.1 The decision record and `docs/missing-features.md`; verified by `python3 dev/check_adr.py`
- [x] 3.2 Size and time of saving a board of 4,050 objects before and after, given in the pull request
- [x] 3.3 Every check of `dev/verify.py` passes
