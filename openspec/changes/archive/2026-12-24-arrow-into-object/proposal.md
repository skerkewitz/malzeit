# Proposal

## Why

To point at something in a screenshot, such as one button in a window, an arrow has to reach into the picture
(issue #338). An end dropped on a picture sticks to it, and the line stops at the picture's edge. That is right for arrows between boxes,
but here the arrow never reaches what it is about. A loose arrow can point at the button and stays behind when the picture is moved.

## What Changes

- An end dropped with Ctrl held goes to exactly that place in the object, and the line and its head end there. It keeps sticking,
  so it moves and scales with the object. Without Ctrl everything stays as it is, for pictures too.
- While an end is dragged the board shows the line as it will be, stopping at the outline or reaching its place, and marks
  the place with a dot or a ring.
- The inspector switches each stuck end between At the edge and At its place.
- The agent's tool can say it for an end.

A line that shows the keys of the present action (#339) is not part of this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: "Ends at their place", "An elbow to a place inside", "Where ends can be at their place" and "Show where an end will stop" are new; "Ends snap to connection points" and "Ends drawn up to the outline" change.
- `connector-text`: "Texts at the ends stand beside the line" changes.
- `inspector`: "Where a stuck end stops in the inspector" is new; "Groups in the inspector" names it.
- `board-files`: "Ends at their place in a file" is new.
- `room-agent`: "Ends that stick" changes.

## Impact

- `web/src/engine/`: `connectorPath.ts`, `connectors.ts`, `objects/connector.ts`, `style.ts`, `commands.ts`, `format.ts` and the
  tools `shape.ts`, `select.ts`, `connecting.ts` and `dots.ts`; `web/src/ui/StyleControls.svelte` and `styleChoice.ts`.
- The file format becomes version 19, for the new property `exact` of a stuck end; the server does not change.
- `agent/malzeit-room/`, `testdata/objects/`, `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md` and a new decision record.
