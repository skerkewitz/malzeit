# Proposal

## Why

The value ring around a knob, gauges, progress rings and pie charts need a part of an ellipse (issue #413), and such rings, scales
and marks need ends that are flat (issue #414). malzeit has whole ellipses only, and rounds every line.

## What Changes

- Arc is a further shape under "More shapes": an open line, with a fill a pie piece, and with a hole a ring segment.
- Two handles set its start and its end, with Shift in steps of 15°. The inspector takes both angles, and the hole while the arc has a fill.
- Arcs without a fill, and connectors with an end without a head, can end flat instead of round. The choice is in the
  inspector only, while there is such an end.
- Copying a style, new shapes, both exports, the conversion to Mermaid and the agent's tool know both.

No new key. Shift is read during the drag of a handle, as during others. Escape during such a drag takes it back, as with every drag.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-tools`: "Choose the shape" changes; "Draw an arc", "Fill an arc" and "Turn a shape into an arc" are new.
- `move-and-resize`: "Set the ends of an arc by its handles" is new.
- `selection`: "How an arc shows" and "Hits on an arc" are new. `eraser` goes by the same hits: no change.
- `connectors`: "Ends at an arc" and "Flat ends at an outline" are new. `connect-from-dots`: "Dots of an arc" is new.
- `drawing-style`: "Flat ends" and "No None for an open arc" are new.
- `inspector`: "Angles and hole in the inspector" and "Ends in the inspector" are new. `quick-bar`: no change.
- `copy-style`: "Ends in a style" is new.
- `shape-text`, `undo-history`, `shared-board`, `board-files`, `board-export`, `shapes-to-mermaid` and `room-agent` get one requirement each.
- `clipboard`, `arranging`, `layout`, `frames` and `formatted-text`: no change, they go by the box.

## Impact

- `web/src/engine/`, the controls in `web/src/ui/`, and the file format, which stays at version 20 of malzeit 0.14.0. The server does not change.
- `agent/malzeit-room/`, `testdata/`, a board of this version in `web/tests/fixtures/`, `docs/` and two decision records.
- Gradients (#417), shadows (#418) and the rotation of shapes (#279) are not part of it.
