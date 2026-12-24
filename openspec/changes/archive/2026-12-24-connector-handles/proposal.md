# Proposal

## Why

Four things about lines and arrows do not do what they look like. Choosing Arrow can draw a line without a head (issue #373).
On a short arrow only the end can be moved, never the start (issue #374). A drag on a text at an end bends a connected
arrow through a place beside it (issue #375). And a box of a checklist can be ticked everywhere but on a connector (issue #394).

## What Changes

- Choosing Line or Arrow sets the heads of new connectors every time, also when it was chosen already. Heads picked before
  that, also for a selected arrow, no longer carry over to the next arrow drawn after choosing Arrow.
- Of all handles of a connector in reach, the nearest is taken. `move-and-resize` said so for the ends against the others; now it says it for all.
- A drag that starts on a text at an end of a connected line changes nothing. On a line that sticks to nothing it moves the line, as before.
- Ctrl+click ticks a box in each of a connector's three texts, as in a note, with one step for Ctrl+Z.
- The file format, the messages of a room, the server and the coding agent's tool do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-tools`: "Choosing Line or Arrow again" is new.
- `drawing-style`: "Connector style" follows from that.
- `move-and-resize`: "The nearest handle of a connector" is new; "Reshape a stuck connector by dragging it" leaves drags on texts to `connector-text`.
- `connector-text`: "A drag on a text at an end" is new; "Links and boxes in a connector's texts" lets boxes be ticked.
- `formatted-text`, `undo-history`, `shared-board`: the rules for ticks cover connectors.

## Impact

- `web/src/engine/engine.ts` (choosing a tool), `web/src/engine/tools/select.ts` (handles, drags, ticks).
- `web/src/engine/ticks.ts`, `web/src/engine/board.ts`, `web/src/room/session.ts` (a tick names its text).
- `README.md`, `docs/missing-features.md`, and a new decision record.
