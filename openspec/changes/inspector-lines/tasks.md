# Tasks

## 1. The engine

- [ ] 1.1 `outlined` in `StyleChanges`, for `restyle`, `styleAfter` and `previewStyle`: a solid outline for shapes with None, all others unchanged, in one change with a colour. Verify with Vitest: None, dashed and arc shapes, new shapes, one undo
- [ ] 1.2 `paper` in `StyleChoice` beside `color`, with the quick bar unchanged. Verify with Vitest in `styleChoice.test.ts` and the existing quick bar tests

## 2. The rows

- [ ] 2.1 `inspectorRows.ts`: the order of the rows and the value of each, also for objects that differ and for new objects. Verify with Vitest for every row of the design's table
- [ ] 2.2 `InspectorRow.svelte` and `InspectorPopup.svelte`: one open at a time, its place, closing, the keyboard, tooltips for cut-off values. Verify with browser tests for the scenarios of "The popup of a row", "How a popup of the inspector closes", "Where a popup of the inspector shows" and "The popups of the inspector with the keyboard"
- [ ] 2.3 The helpers in `web/e2e/fixtures.ts` open the row of a setting before they use it. Verify with `width.spec.ts` and `restyle.spec.ts` once 3 and 4 are in

## 3. The colour popup

- [ ] 3.1 `ColorPopup.svelte`: the few colours, recently used, wheel, brightness, opacity, hex with copy, loupe and add. A colour is a change when it is let go. Verify with browser tests for "The colour popup", "Changes in a popup of the inspector" and "Several colours tried in the inspector"
- [ ] 3.2 All colours with Edit palette… in place. Verify with "Unfold the palette" and the existing palette tests
- [ ] 3.3 The kinds, the gradient's bar with swap, and its numbers. Verify with "The two colours of a gradient" and `gradients.spec.ts`
- [ ] 3.4 None in the popup of Outline, greyed out with its reason where it cannot be picked; As the outline for the text of shapes. Verify with "None as the colour of an outline", `no-outline.spec.ts` and `text-colour.spec.ts`
- [ ] 3.5 The edge of a selected colour, also on a blue. Verify with "A selected blue" and by looking at it at 100% and 200%
- [ ] 3.6 The colours of a mind map open the same popup. Verify with `mindmap-colours.spec.ts`

## 4. The other popups

- [ ] 4.1 Position and size with the proportions lock, angle and opacity. Verify with `place-fields.spec.ts`, `rotate.spec.ts`, `opacity.spec.ts` and `keep-proportions.spec.ts`
- [ ] 4.2 Shape, Corners and Arc. Verify with `corners.spec.ts`, `polygons.spec.ts`, `arcs.spec.ts` and `more-shapes.spec.ts`
- [ ] 4.3 Stroke, with 0 as None and the ends. Verify with "A width of 0", `width.spec.ts` and `line-ends.spec.ts`
- [ ] 4.4 Shadow and Shadow colour. Verify with `shadows.spec.ts`
- [ ] 4.5 Route, Start and End, with Swap heads and where a stuck end stops. Verify with `swap-heads.spec.ts`, `exact-ends.spec.ts` and `connector-looks.spec.ts`
- [ ] 4.6 Font, Layout and Format. Verify with `fonts.spec.ts`, `text-size.spec.ts`, `text-spacing.spec.ts`, `text-width.spec.ts` and `code-blocks.spec.ts`

## 5. The panel

- [ ] 5.1 Heading with the menu for the short ID, rows, then actions and fields; locked objects, tools and nothing selected. Verify with `inspector.spec.ts` and `what-is-selected.spec.ts`
- [ ] 5.2 Remove `StyleGroups.svelte`, `inspectorGroups.svelte.ts`, the panel half of `StyleControls.svelte`, `ObjectId.svelte` if nothing uses it, and `inspector-groups.spec.ts`. Verify with `npx knip` and the type check
- [ ] 5.3 The remaining browser tests that use the inspector, each still proving its scenario. Verify with the whole browser run
- [ ] 5.4 Typing and dragging with others in a room, with a popup open. Verify with the `-room` tests of place fields, shadows, gradients, opacity and typed previews

## 6. Documents

- [ ] 6.1 The decision record, made with `dev/new_adr.py`. Verify with `python3 dev/check_adr.py`
- [ ] 6.2 `docs/ui-philosophy.md`: rows and popups in place of the sections, with the rules for a new setting. Verify that no passage names a section or Collapse all any more
- [ ] 6.3 `docs/glossary.md`: inspector row, inspector popup, colour popup; "inspector section" goes into the table of names that are gone; new pictures. Verify with `python3 dev/check_names.py`
- [ ] 6.4 `guide/pages/change.md` and the pictures of the guide. Verify with `npm run guide-pictures` and the build of the guide

## 7. Together

- [ ] 7.1 `python3 dev/verify.py` passes
- [ ] 7.2 By hand, in windows 800, 1280 and 1920 pixels wide: a rectangle, an arrow, a note, a text, an image, a frame, a mind map, and a shape, an arrow and a note together. Every popup is wholly in sight and every row fits its value

## Workflow follow-up

- Archive the change in the same pull request, after 7.1 and before the review.
- After the merge, decide with some days of use: a floating panel, a shorter list for objects of different kinds, and the colour popup in the quick bar.
