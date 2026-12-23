# Proposal

## Why

A Mermaid flowchart is quick to write but cannot be arranged: Mermaid decides where every box goes. Malzeit
has shapes and connectors for exactly that, so a flowchart gets no editor of its own and is converted instead
(ADR-6HX9EB3K, issue #96).

## What Changes

- "Convert to shapes" for a flowchart, in the quick bar's More menu and in the inspector. It adds the flowchart
  as shapes, connectors and frames beside the diagram, which stays, as one step in the history.
- Boxes, arrows, texts and colours are taken over; what malzeit has no counterpart for is replaced by the
  nearest thing or left out, and one message says so.

Diagrams of other types stay as they are. The way back, from shapes to a flowchart, is issue #211.

## Capabilities

### New Capabilities

- `flowchart-conversion`: what a flowchart becomes.

### Modified Capabilities

- `quick-bar`, `inspector`: where the command is.

## Impact

- `web/src/engine/flowchart.ts`, `flowchartShapes.ts`, `engine.ts`, `mermaid.ts`; `web/src/ui/drawnNodes.ts` measures
  the drawing.
- No new kind of object and no change to the file format or the server.
- `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and a new decision record, ADR-6HYGENM0.
