# Proposal

## Why

A pasted picture and a new diagram never arrive when the user presses the mouse button before they are ready
(issue #358). Pasted text and a new diagram do arrive, but close the field the user is writing in, throw away a
polygon and take over the drag (issue #359). Both happen in the first seconds after the page has loaded, while
Mermaid's code is fetched, and with large pictures at any time.

## What Changes

- What is ready late is added in every case, and leaves alone what the user does by then: tool, selection, view,
  focus, open field and drag.
- During a drag it is added when the drag ends.
- It stays selected, with its editor open for a new diagram, when the user did nothing else.
- It is a step of its own in the history.
- When another board is open by then, it is not added there, and a message says so.

The same holds for both conversions between shapes and Mermaid.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `clipboard`: the rule for everything that is ready late; pasted text points to it.
- `images`: pasted and dropped pictures.
- `mermaid-diagrams`: a new diagram, and when its editor stays closed.
- `shapes-to-mermaid`, `flowchart-conversion`: the results of the conversions.
- `undo-history`: a late arrival is a change of its own.

## Impact

- `web/src/engine/arrivals.ts` is new; `engine.ts`, `boardClipboard.ts` and `boardImages.ts` add through it.
- The file format, the server and the agent's tool do not change.
- ADR-6J2T828A is new. There is no design document: the record holds the design.
