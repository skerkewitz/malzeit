# Proposal

## Why

Labels for the rows of a table or for swimlanes are written upwards to save width, and the pointer of a knob in a UI mockup is a bar at
an angle. Until now only images turn, so the label column has to be as wide as its longest word (issue #279).

## What Changes

- Shapes of every kind and texts can be rotated as images can: by the handle, by Rotate right (Shift+R) and Rotate left (Shift+L), and by a typed
  angle in the inspector. No key is new or changed. The text in a shape turns with it.
- A turned text, and the text of a turned shape, is written upright and goes back to its angle afterwards. A label at an angle keeps its own upper
  left corner when it gets longer.
- The connect dots, the corners of a polygon, the sides of a text, and links and boxes to tick work where they are on the board.
- File format version 20, which images at an angle brought already: a shape and a text can have an `angle`. The coding agent's tool knows it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `move-and-resize`: what can be rotated, where the handle is on a shape, sides of a text and corners of a polygon at an angle, new objects start upright.
- `text-tool`, `shape-text`: writing at an angle, and what stays in place when a text changes.
- `formatted-text`: links and boxes at an angle.
- `connect-from-dots`: dots, copies and other shapes at an angle.
- `connectors`: ends at a turned shape.
- `selection`: a turned shape without an outline is hit at its words.
- `inspector`: the angle of shapes and texts, and H of a text on its side.
- `copy-style`, `shapes-to-mermaid`: they leave the angle out.
- `quick-bar`: room for the handle of a shape.
- `board-search`: the marks of a hit at an angle.
- `board-files`, `board-export`, `room-agent`: the angle in a file, an export and the tool.

## Impact

- `web/src/engine/`: `turn.ts`, `objects/turnable.ts`, `transform.ts`, `dragged.ts`, `place.ts`, `shapes.ts` and the tools that write, resize and connect.
- `web/src/ui/Bar.svelte`, `placement.ts`.
- `agent/malzeit-room/`, `testdata/`, the documents, and a new decision record.
