# Design

## Where the picture lies

`pictureBox(o, pw, ph)` in `objects/image.ts` is the one place that says where an image's
picture is drawn, in canvas units, for the canvas and the SVG alike:

- Fill: scale by `max(w / pw, h / ph)`, centred. Fit: scale by `min`, centred.
- Crop: `o.crop`, a box relative to the image's top left corner, in canvas units.
- While the picture's size is not known (not loaded yet), the box itself.

Both painters clip to the box and draw the picture at that place. The SVG uses an inner `<svg>`
with the image's box, which cuts off what lies outside as a clip path would, without an id that
two exported images could share.

## The file

`fit` is left out for Fill, so a board without modes is written as before, apart from the
version. `crop` is written only for Crop and is required with it. It is relative to the box so
that moving an image, which only changes `x` and `y`, needs no change of the crop, and a copy
pasted elsewhere keeps it. Width and height of the crop are canvas units, not shares of the
picture, so the crop does not depend on the picture's pixels.

## Resizing

The definition's `transform` scales a cropped picture with the box: by the geometric mean of the
two factors, about the place of its middle, so a group of objects that is resized takes the
picture along and the picture keeps its proportions. The Select tool's resize of a single
cropped image does not use it: the box is a window, so the picture stays where it is on the
board (`windowed`). `keepsRatio` becomes false; Shift keeps the proportions, as for rectangles.

## Cropping

Cropping is a state of the Select tool: the image, as it was before and as cropping started.
While it is on, the tool is busy, so the engine does not reset the board to the shared state
between drags, and all drags are recorded as one change when it ends: by Enter or Escape
(the engine's keys ask the tool first), by a press that is not on the box's handles or the
picture, or by anything that finishes the tool. A cropping that changed nothing puts the image
back as it was, so opening Crop from the quick bar on a Fill image and leaving it again changes
nothing. Choosing Crop as the mode is its own change (the mode, starting from what was seen),
then cropping opens.

The box's handles win over the picture's corners where both are in reach, since they are on the
same spot when cropping starts. The picture is drawn whole on the live layer at a third of its
opacity, clipped to the area outside the box, with its outline and corner handles.
