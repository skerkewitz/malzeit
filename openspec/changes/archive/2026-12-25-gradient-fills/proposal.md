# Proposal

## Why

A mockup of a panel, a knob cap or a button looks flat with one colour (issue #417). A fill that goes from one colour to another gives
them light and depth.

## What Changes

- The fill of every kind of shape can go from its colour to a second one, along a line or outwards from a centre.
- The Fill section of the inspector gets Plain, Linear and Radial. With one of the last two it also shows the second colour, a button that
  swaps the two, and the direction, or the centre and the reach, as numbers.
- A single selected shape with a gradient shows the gradient's line on the board, with a handle at each end.
- The quick bar stays as it is: its fill is the first colour, and No fill takes the gradient away.
- Copying a style, new shapes, both exports, the overview map, the conversion to Mermaid and the agent's tool know it.

No new key. Shift and Ctrl are read during the drag of a handle, as during others. Escape during such a drag takes it back, as with every drag.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "Gradient as a fill" is new.
- `inspector`: "Gradients in the inspector" is new; "Collapse a section" changes its example of a section with one setting, as a shape's Fill has more now.
- `move-and-resize`: "Set a gradient by its handles" is new.
- `quick-bar`, `copy-style`, `undo-history`, `shared-board`, `board-files`, `board-export`, `overview-map`, `shapes-to-mermaid` and `room-agent` get one requirement each.
- `selection`, `eraser`, `clipboard`, `connectors`: no change, a gradient fills the same area as a colour.

## Impact

- `web/src/engine/`, the controls in `web/src/ui/`, and the file format, which stays at version 20 of malzeit 0.14.0. The server does not change.
- `agent/malzeit-room/`, `testdata/`, a board of this version in `web/tests/fixtures/`, `docs/` and a decision record.
- Shadows (#418), gradients of outlines, texts, notes and frames, and more than two colours are not part of it.
