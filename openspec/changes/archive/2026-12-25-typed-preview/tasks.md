# Tasks

## 1. Engine

- [x] 1.1 `previewPlace`, previews made again after a change of the board, growing shapes in a style's preview; verified by the scenarios in `web/e2e/typed-preview.spec.ts` and `web/e2e/typed-preview-room.spec.ts`

## 2. Page

- [x] 2.1 `numberField` with `preview`, in every control with a number field; verified by a test in `web/e2e/typed-preview.spec.ts` that types into each of them
- [x] 2.2 Escape in the quick bar's controls drops a number; verified by `web/e2e/typed-preview.spec.ts`
- [x] 2.3 The quick bar, the inspector and the field stay in place; verified by `web/e2e/typed-preview.spec.ts`

## 3. Room

- [x] 3.1 A preview is not sent, and follows what others change or delete; verified by `web/e2e/typed-preview-room.spec.ts`

## 4. Documents

- [x] 4.1 UI philosophy in step and a decision record; verified by `python3 dev/check_adr.py`
- [x] 4.2 Every check of `dev/verify.py` passes
