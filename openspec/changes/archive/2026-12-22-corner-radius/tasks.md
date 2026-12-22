# Tasks

## 1. Model, check and file

- [x] 1.1 `radius` on `ShapeObject`, `ShapeKind` without `roundrect`, `ShapeEntry`, `entryOf`, `cornersOf`, `drawnCorners` and the presets in `shapes.ts`; the check with the `roundrect` migration in `objects/shape.ts`; verify with `web/tests/shapes.test.ts`
- [x] 1.2 `FORMAT_VERSION` 13; verify with `web/tests/format.test.ts`
- [x] 1.3 A `set` of `roundrect` from an older browser in `room/session.ts`; verify with a test in `web/tests/`
- [x] 1.4 The fixtures of 0.6.0 with a rounded box, the step in `expectedObjects`, the check in `e2e/old-versions.spec.ts`; verify with `tests/old-versions.test.ts` and "An old rounded box"

## 2. Drawing, text and export

- [x] 2.1 The outline with rounded corners scaled to fit, the text area, the SVG path; verify with unit tests and the browser tests "One radius", "Each corner", "A pill", "Room again", "Text in a pill", "Rounded corners in an SVG"

## 3. Changing it

- [x] 3.1 `reshaped` with entries, `reradiused`, `StyleChanges.radius`, `setRadius` in the engine, the tool drawing a rounded box; verify with "A rounded box is a rectangle", "Ellipse to rounded box", "Resize a rounded box"
- [x] 3.2 The corners in the inspector and the quick bar (`StyleControls.svelte`, `styleChoice.ts`, `Bar.svelte`, `Inspector.svelte`, icons); verify with "A rectangle selected", "Radius for two rectangles", "One corner", "A pill from the quick bar", "A rectangle with a radius shows as a rounded box", "Corners come back"

## 4. Records and documents

- [x] 4.1 A decision record that amends ADR-6HPC35GD; verify with `python3 dev/check_adr.py`
- [x] 4.2 `docs/ui-philosophy.md`, `docs/missing-features.md`, `README.md`, `web/tests/fixtures/README.md`; verify by reading ("Text in a pill" is proven by `web/tests/shapes.test.ts`, listed in `dev/check_scenarios.py`)
- [x] 4.3 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request.
