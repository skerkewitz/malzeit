# Proposal

## Why

A large board has areas within areas: a system with its services, a sprint with its days. Frames hold no
frames, so an inner area does not move along with the outer one, a subgraph in a subgraph loses its place
when a flowchart is converted, and no frame can be put in front of anything (issue #329).

## What Changes

- A frame belongs to a larger frame as any object does: when it is drawn, moved or resized, by its middle.
- Moving, copying, deleting, exporting and Remove frame work through all levels.
- What a frame holds lies in front of it. A frame that the user orders stands in the drawing order as one
  thing with all it holds. Until then it lies below everything beside it, so boards of older versions look the
  same.
- The board does not draw the title of an inner frame. The frame keeps its name, and the inspector shows it.
- Of frames that two people put into each other at once, one counts as being in none, the same everywhere.
- A subgraph in a subgraph becomes a frame in a frame, and back.
- The coding agent's tool reads and writes frames in frames.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: what a frame holds, its title, and every command on it; "The drawing order in frames" and "Frames
  that hold each other" are new.
- `arranging`: frames in the drawing order.
- `flowchart-conversion`, `shapes-to-mermaid`: subgraphs in subgraphs.
- `connectors`, `quick-bar`, `selection`: the title that is not drawn.
- `board-export`: the titles in a picture.
- `board-files`: boards of older versions.
- `room-agent`: frames in frames from the tool.

## Impact

- The frames, the drawing order, hit tests, exports and both conversions in `web/src/engine/`.
- `agent/malzeit-room/`, and cases that both sides run in `testdata/frames/`.
- The file format becomes 19. The server does not change.
- Not part of this: collapsing frames (#336), the tab for titles (#340), relative places in the tool (#328).
