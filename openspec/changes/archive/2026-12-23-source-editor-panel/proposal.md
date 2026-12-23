# Proposal

## Why

The source editor is the way to change most diagrams, and in a large one finding the right line is the
slow part (issue #192). A click on a part of the diagram could lead there, but the editor is modal, so
the board cannot be clicked while it is open.

## What Changes

- The source editor is a panel over the page, which stays usable: the board can be panned and zoomed, and
  a double-click on another diagram switches the editor to it.
- Escape, Close, a click beside the diagram and picking a tool close it, as does what ends the edit
  otherwise, such as undo, exporting or saving. What was typed is always on the board by then, also the keys
  of the last moment.
- A click on a part of the diagram puts the cursor at its source, and a double-click opens the editor there.
- Edits of a source in the inspector follow the same rule about the last keys.

Mermaid's language package gives the place in the source for the parts of every diagram type tried, so the
jump works for all of them and not only for flowcharts. A part of a diagram inside another one leads to the
box that holds it.

Not part of this: showing in the drawing which part the cursor is at.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mermaid-diagrams`: "Source editor panel" and "The page while the source editor is open" replace
  "Source editor", which was modal. New are "Typed text is never lost", "The source editor closes with
  its edit", "Changes by others during an edit", "From the drawing to the source", "A click
  where nothing is drawn" and "The place a part leads to".
- `undo-history`: "Diagram changes in the history" says what a change to the diagram during an edit does.

## Impact

- `web/src/engine/`: the edit of a source and what ends it. `web/src/ui/`: the source editor, the
  inspector's source box. The file format, rooms and the server do not change.
- A new record amends ADR-6HKVVH0Q, which made the editor modal.
- `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`.
