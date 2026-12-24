# Proposal

## Why

A shape with the text fit Overflow shows its lines above and below its outline, but an export cuts them off 24 units from
the shape. A line more than 48 wide loses its edges the same way (issue #376). The spec contradicts itself: the text
of a shape is "not cut to the shape", and "Crop" measures the shape without its text.

## What Changes

- An exported image covers everything that is drawn of the objects, and 24 units around that: text outside a shape, the
  width of lines, heads, the texts of connectors, the titles of frames and the shadows of notes. PNG, SVG and Copy
  image are the same.
- An image of objects with lines is larger than before by the width of the line, also where nothing was cut off: a
  rectangle 200 by 100 with a medium line gives 251 by 151 units, not 248 by 148. Texts, images and
  diagrams alone give the same size as before.
- The picture a coding agent gets of the board or of a frame covers the same.
- What a selection shows, zoom to fit, snapping and frames do not change, nor does the file format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-export`: "Crop" says that the image holds all that is drawn; "PNG" has the new size in its scenario.
- `room-agent`: "What a picture shows" says the same of a picture of the board.

## Impact

- `web/src/engine/export.ts`, a new `web/src/engine/drawnBox.ts`, and the numbers of the notes' shadow in
  `painter.ts` and `render.ts`.
- `README.md` and a new decision record.
