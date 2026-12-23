# Proposal

## Why

Mermaid has brackets of their own for fifteen shapes of a flowchart, and malzeit can draw seven of them. A
flowchart drawn by hand lacks the other eight, and converting to and from Mermaid (issues #96 and #211)
would lose them (issue #213).

## What Changes

- Eight further shapes: hexagon, two parallelograms, two trapezoids, double-sided box, double circle and
  notched flag. They take text, fill, outline style and the ends of connectors as every shape does.
- They stand in a group "More shapes" below the plain ones wherever a shape is chosen. Their tooltips say what
  they usually stand for in a flowchart.
- The double circle has equal sides and keeps its proportions, as Circle does.
- Files are written in format version 17. Malzeit 0.10.0 and older refuse them with the message for newer files.

The shapes Mermaid knows only by name are not part of this.

## Capabilities

### Modified Capabilities

- `shape-tools`: the eight shapes, how they are drawn, chosen and changed.
- `shape-meanings`: the fourth group in the choosers.
- `shape-text`: where their text lies.
- `board-files`: they come back from a file.

`connectors`, `board-export` and `selection` do not change: their rules go by a shape's outline, whatever it is.

## Impact

- `web/src/engine/shapes.ts` (outline, text area), `types.ts`, `format.ts`; the lists and icons in `web/src/ui/`.
- The server does not change: it does not look at the kind of a shape.
- `README.md`, `docs/vision.md`, `docs/missing-features.md`, `docs/ui-philosophy.md`, and a new decision record,
  ADR-6HYD84K8.
