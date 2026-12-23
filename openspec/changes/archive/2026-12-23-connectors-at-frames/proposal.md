# Proposal

## Why

In a Mermaid flowchart an arrow can end at a subgraph, and `--x` draws a cross. A connector can do neither, so
both would be lost when a flowchart is converted into shapes and back (issue #214, for #96 and #211).

## What Changes

- An end sticks to a frame within 6 screen pixels of its edge and on its name, and follows the frame. It always
  lies on the edge. The inside of a frame stays free for ends on nothing.
- What lies at the edge of a frame goes before the frame. The middles of its sides are connection points, its
  centre is none.
- A connector comes to the edge from inside or outside, by where its other end is.
- A cross is the ninth head. The inspector shows the heads in rows of five and four.
- **BREAKING** The file format is version 17. An older malzeit says that a newer one wrote the file, and a room
  with this version takes no older browser, as with every new format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: ends at frames, how they are drawn there, and the cross.
- `board-files`: both in a file.

## Impact

- `web/src/engine/connectors.ts`, `connectorPath.ts`, `tools/dots.ts`, and the tools that draw and drag ends.
- A new decision record, ADR-6HYDBT6B.
- `README.md`, `docs/missing-features.md` and `docs/ui-philosophy.md`.
