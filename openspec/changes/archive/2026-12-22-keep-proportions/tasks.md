# Tasks

## 1. Model, check and file

- [x] 1.1 `keepRatio` on `ShapeObject`, `ImageObject` and `NoteObject`; the checks in `objects/shape.ts`, `image.ts`, `note.ts`; `keepsRatio(o)`; verify with unit tests in `web/tests/`
- [x] 1.2 New images with `keepRatio` in `engine.ts`; verify with "A pasted image" and "A pasted screenshot keeps its proportions"
- [x] 1.3 The 0.6.0 fixtures read without it; verify with `tests/old-versions.test.ts` and "An old image takes any proportions"

## 2. Resizing and growing

- [x] 2.1 The resize drag asks `keepsRatio(o)`; verify with "A rectangle keeps its proportions", "A selection with a square", "A square note stays square", "Crop keeps the window's proportions"
- [x] 2.2 `grownHeight` and `grown` with the ratio; verify with "A growing circle"
- [x] 2.3 Two resizes meeting in a room; verify with a unit test of patches ("Two resize one circle")

## 3. Square and Circle

- [x] 3.1 `square` and `circle` entries, `entryOf`, `reshaped`, the tool drawing them, the icons; verify with "Draw a circle", "Draw a square", "Rectangle to square", "A circle shows as a circle", "Pick the cloud"

## 4. The inspector

- [x] 4.1 `StyleChanges.keepRatio`, `setKeepRatio`, the Size section with the checkbox; verify with "Keep proportions for two objects", "Mixed", "A flat box for a screenshot"
- [x] 4.2 Browser tests that resize images to other proportions switch the setting off first

## 5. Records and documents

- [x] 5.1 A decision record for the property; verify with `python3 dev/check_adr.py`
- [x] 5.2 `docs/ui-philosophy.md`, `docs/missing-features.md`, `README.md` (the fixtures need nothing new: the format stays 13); verify by reading
- [x] 5.3 `python3 dev/verify.py` passes
