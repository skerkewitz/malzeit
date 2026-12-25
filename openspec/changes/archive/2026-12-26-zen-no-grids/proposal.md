# Proposal

## Why

Zen Mode is for showing a board, and grids are aids for drawing. They stayed behind the drawing when all controls were gone, while
exported images leave them out (issue #530).

## What Changes

- In Zen Mode the board's grid and the layout grids of frames are not drawn, on the page of the person who switched it on.
- No setting changes, and nothing is sent or stored: the others in the room keep their grids, and after Zen Mode they show as before.
- The viewing page draws the grids as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: what shows in Zen Mode.

## Impact

- `web/src/engine/layers.ts` and `web/src/engine/engine.ts`; `docs/ui-philosophy.md`.
- No change of the file format, of what is sent to a room or of the agent's tool.
