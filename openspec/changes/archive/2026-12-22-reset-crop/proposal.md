# Proposal

## Why

While cropping, a picture that was moved or scaled too far cannot be brought back in one step.
The only way is hidden: choose Fit and then Crop again, which fits the whole picture into the
box. Trying the board after the image modes (#161), Reset was missing.

## What Changes

- While an image is being cropped, Reset takes Crop's place in its quick bar.
- Reset fits the whole picture into the box, centred, as Fit then Crop does; the box stays, and
  the image stays in Crop.
- Reset is part of the cropping: ending it and undoing brings back the image as it was before
  cropping started.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `images`: "Cropping" gets Reset.
- `quick-bar`: one image's quick bar shows Reset instead of Crop while cropping.

## Impact

`web/src/engine/tools/select.ts` (`resetCrop`, `croppingId`), `engine.ts` (`resetCrop`,
`ImageInfo.cropping`, a mode chosen while cropping ends it first), `ui/Bar.svelte`, README and
`docs/ui-philosophy.md`.
