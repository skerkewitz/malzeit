# Proposal

## Why

Boards have grown to hundreds of objects, and with frames in frames the board no longer shows what belongs to what (issue #337). Getting to an
object, or putting it into another frame far away, takes panning and zooming. A prototype settled how a tree of the board looks and feels.

## What Changes

- A button on the left edge of the board opens the hierarchy panel: the board as a tree of frames, groups and objects, front first. It is closed when the page opens.
- The panel is docked at the left, or a floating window that can be moved and made higher. A switch in it changes between the two, and the browser remembers the choice.
- A row shows the text or name of an object, or its type without one, and its short ID below.
- More than eight loose objects in a row beside frames show as one row that opens, so that frames are not far down the list.
- The frames and groups around the rows in sight stay at the top of the list.
- A click on a row selects the object and brings it into view. What is selected on the board shows in the tree, also after it went into another frame.
- Dragging rows changes the frame, the group and the drawing order. What goes into another frame also moves to a free place in it on the board.

No key opens the panel. Not part of this: renaming, locking, hiding or deleting in the tree, and moving through it with the keyboard.

## Capabilities

### New Capabilities

- `hierarchy`: what the hierarchy panel shows, how it goes together with the selection, and what dragging in it changes.

### Modified Capabilities

- `page-layout`: the button on the left edge, where the panel is docked and floating, when it does not show, and what keeps clear of it.
- `undo-history`: a drop in the hierarchy is one change.
- `giving-up`: Escape during a drag in the hierarchy.

## Impact

- `web/src/engine/`: a new `boardTree.ts`, and changes to `engine.ts`, `index.ts`, `arrange.ts` and `frames.ts`.
- `web/src/ui/`: new `HierarchyPanel.svelte` and `hierarchyRows.ts`, and changes to `App.svelte`, `placement.ts`, `overBoard.svelte.ts`, `icons.ts` and what is placed beside the docked panel.
- Documents: `docs/glossary.md` with its pictures, `docs/ui-philosophy.md`, `docs/missing-features.md`, and a page of the user guide where it fits.
- The server, the file format and the coding agent's tool do not change: a drop sets properties that objects have already.
