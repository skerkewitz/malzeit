# Proposal

## Why

Several specs say something else than the board does, where the board is right (issue #399), and a few contradict each
other. Whoever reads them builds or reports the wrong thing. Each point was checked against today's board first.

## What Changes

The board stays as it is. The text changes:

- Specs that contradicted each other: where the outline and line style are offered, when text wraps, what the page title is,
  how large a circle at an arrow's end is, when a width and the note colours are offered, and what an arrow from a dot looks like.
- Behaviour that was missing: the quick bar beside pictures and frames, resizing an arrow without its objects, Shift and the
  grid, the double-click on a frame's edge and on an image, the names of frames in a copy, writing on a connector in a
  room, and how many change ids a room remembers.
- Promises that went too far: small headings, dashes from Mermaid, tooltips on buttons that only bear their name, and the
  "one of six shapes" of the shape tool.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: where the outline style, the line style, the width and the text size are offered; what goes by another object.
- `quick-bar`: the style it shows for texts and for shapes beside diagrams, images and frames.
- `formatted-text`: small headings; code and tables in a text with a width.
- `text-tool`, `shape-text`: the size of headings, as in a note.
- `board-files`: the page title is the board's name.
- `connect-from-dots`: the size of Square, Circle and Double circle at an arrow's end.
- `connectors`: an end comes loose when the connector is resized without its object.
- `layout`: what Shift and kept proportions keep off the grid.
- `frames`, `selection`: a double-click on a frame's edge opens its name, one on an image its cropping.
- `clipboard`: the names of copied frames.
- `presence`: writing on a connector.
- `room-server`: how long "at most once" holds.
- `flowchart-conversion`: dashes become the nearest line style.
- `page-layout`: which controls need no tooltip.
- `shape-tools`: the six plain shapes are not all the tool draws.
- `sticky-notes`: when the note colours are offered.

## Impact

Specs, `docs/ui-philosophy.md` on tooltips, and browser tests for the new scenarios. No code, no file format and no server
change. There is no design document, as nothing is built.
