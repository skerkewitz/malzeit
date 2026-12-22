# Tasks

## 1. Model and file

- [x] 1.1 `fit` and `crop` on `ImageObject`, `pictureBox`, `croppedTo`, `windowed`, the check and the transform in `objects/image.ts`; verify with `web/tests/image.test.ts`
- [x] 1.2 `FORMAT_VERSION` 12; verify with `web/tests/format.test.ts`
- [x] 1.3 The fixtures of format 12 (`develop-161`) with a cropped image, and the check of a cropped picture in `e2e/old-versions.spec.ts`; verify with `npx playwright test e2e/old-versions.spec.ts`

## 2. Drawing and export

- [x] 2.1 Canvas and SVG draw the picture at `pictureBox`, cut to the box; verify with `web/tests/export.test.ts` and the browser tests of each mode and "A cropped image in an SVG"

## 3. Cropping and the mode

- [x] 3.1 `setImageFit` and `cropImage` in the engine, cropping in the Select tool, Enter and Escape end it; verify with the browser tests of "Cropping" in `e2e/image-modes.spec.ts`
- [x] 3.2 Images resize freely, Shift keeps the proportions, a cropped image alone is a window; verify with "Image takes any proportions" and "Crop keeps the picture where it is"

## 4. Controls and docs

- [x] 4.1 Mode in `ImageFields.svelte` (Details popover and inspector), Crop in the quick bar; verify with "An image selected", "An image" (quick bar) and "A new image is in Fill"
- [x] 4.2 `docs/ui-philosophy.md`, `README.md`, `docs/missing-features.md` where they speak of images
