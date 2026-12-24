# Proposal

## Why

While the connection to the room is lost, the message about it lies over the row below the toolbar (issue #409). The
choices under it can be neither seen nor clicked for as long as the connection is away, although the message tells
people to keep drawing.

## What Changes

- The message stands below the toolbar and below the active tool's row, and moves when the row appears, goes or gets
  higher.
- It gives way to the quick bar, and a notice gives way to it. Popups lie over it.
- Presses go through it to the board.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: "Where the message about a lost connection shows" and "What the message about a lost connection gives way
  to" are new, and "Where a notice shows" names the message among what a notice keeps off.

## Impact

- `web/src/ui/`: the message becomes a component of its own, the row reports its height, and `placement.ts` finds the
  message's place. The engine, the server and the file format do not change.
- `docs/ui-philosophy.md`.
