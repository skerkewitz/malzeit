# Proposal

## Why

An image always keeps its proportions when resized, and its picture is stretched to its box. A
screenshot cannot be cut down to the part that matters in a call, nor put into a box of other
proportions. Design tools solve this with a mode that says how a picture sits in its box; Figma's
Fill, Fit and Crop are what people know (issue #161).

## What Changes

- An image gets a mode: **Fill** (the default), **Fit** or **Crop**.
  - Fill: the picture covers the box with its proportions, centred; what sticks out is cut off.
  - Fit: the whole picture shows, with its proportions, centred; the rest of the box is empty.
  - Crop: the picture keeps the size and place it was given, and the box is a window onto it.
- An image's box takes any proportions when resized, as a rectangle's does; Shift keeps them.
- Cropping: Crop in the quick bar, a double-click on the image or choosing Crop as the mode
  opens it. The whole picture shows, dimmed outside the box; a drag moves it, its corners scale
  it with its proportions. Enter, Escape or a click elsewhere ends it, as one change.
- The mode is chosen in the image's Details popover and in the inspector, as three buttons.
- The file format goes up to 12: an image may hold `fit` ("fit" or "crop") and, for Crop, `crop`,
  where the picture lies relative to the box. Images of older files open as Fill; their box has
  the picture's proportions, so they look as before. **BREAKING** for older malzeit releases only:
  they cannot open the new files, as with every format change (ADR-6HRH9KN6).
- Export shows each image as the board does, cut to its box.
- Out of scope: a Stretch mode (today's behaviour; a distorted screenshot is almost never wanted,
  and Figma has none), Tile, and rotating a picture inside its box.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `images`: the modes and cropping.
- `move-and-resize`: an image no longer always keeps its proportions.
- `quick-bar`: one image's quick bar holds Crop.
- `inspector`: the image details hold the mode.
- `board-files`: images of files before format 12 open as Fill.
- `board-export`: an image in an SVG is cut to its box.

Other specs, no change: undo-history (cropping is one change, said in `images`), clipboard and
live collaboration (the mode and the crop are properties of the image, copied and shared as any
other), selection.

## Impact

`web/src/engine/objects/image.ts` (where the picture lies, the check, the transform),
`render.ts` and `export.ts` (drawing it cut to the box), `tools/select.ts` (cropping),
`engine.ts` (`setImageFit`, `cropImage`, Enter and Escape), `format.ts` (version 12),
`ui/ImageFields.svelte` (the mode) and `ui/Bar.svelte` (Crop), the fixtures of old versions
and `docs/ui-philosophy.md`.
