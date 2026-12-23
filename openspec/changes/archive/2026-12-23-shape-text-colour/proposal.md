# Proposal

## Why

A shape has one colour for its outline and its text. White text on a dark fill is not possible without a white
outline, nor is black text in a red one, though both are common in architecture diagrams (issue #275).

## What Changes

- The text of a shape can have a colour of its own, white included. Without one it has the outline's, as before.
- The inspector and the quick bar offer it when a selected shape has text, with "As the outline" first.
- Copying a style takes it along.
- A converted Mermaid flowchart keeps the colours of line and text of its boxes, and so does the way back.
- No text turns white by itself on a dark fill, and the text of a connector keeps its line's colour.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-text`: "Text colour" is new; "Text sits in the middle of the shape" names it.
- `quick-bar`: "Text colour in the quick bar" is new.
- `inspector`: "Text colour in the inspector" is new.
- `copy-style`: "Copy a style" has the text colour.
- `flowchart-conversion`: "Colours of the source" and "Say what is different" keep both colours of a box.
- `shapes-to-mermaid`: "The source" has a scenario for it.

## Impact

- The shape object, its check and drawing, and the commands in `web/src/engine/`; the file format stays version 17,
  since no released malzeit writes it yet.
- The colour controls in `web/src/ui/`.
- What a coding agent can draw in a room, in `agent/malzeit-room/`.
- The server does not change.
- `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and a new decision record.
