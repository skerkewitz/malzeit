# Proposal

## Why

Drawing a flowchart takes three steps per box, draw it, connect it and write in it, with a change of
tool between them (issue #212). Miro does all of it from the selected shape. A prototype of the same in
malzeit was tried and feels right.

## What Changes

- A selected shape or note shows four dots around it. Resting on one shows a faint preview; a click
  adds a copy, connected by an arrow and open for writing.
- The dots also show while the object's text is written, so the next shape follows without Escape.
- An arrow dragged from a dot connects to the object it is dropped on. Dropped on the empty board, it
  opens a menu of what to add at its end: the same again, a text, a note or any shape.
- Objects have four connection points on their outline. They show while the end of a connector is
  dragged near, and the end snaps to one that is close, also with the connector tool and when an end
  of an existing connector is moved. Elsewhere an end still stays where it is dropped.
- A connector drawn from a dot looks like the last one the user drew.
- The quick bar keeps clear of the dots.
- The file format, the room's messages and the server do not change.

## Capabilities

### New Capabilities

- `connect-from-dots`: the dots around a selected shape or note, the copy a click adds, the arrow
  dragged from a dot and what can be added at its end.

### Modified Capabilities

- `connectors`: connection points, and ends that snap to them.
- `quick-bar`: the bar's distance from a selection with dots, and where the menu at an arrow's end is.
- `undo-history`: an added object and its arrow are one change.

## Impact

- `web/src/engine/tools/`: a new module for the dots and connection points, the Select and Lasso tools,
  the connector tool, and an empty text that the text tool takes away again.
- `web/src/engine/engine.ts`: the connector drawn last, and the arrow that waits for a choice.
- `web/src/ui/`: a new menu, `Bar.svelte`, `placement.ts`, `App.svelte`.
- Existing browser tests that drop an end near the middle of a side, or measure the quick bar's distance.
- A new decision record; `README.md`, `docs/vision.md`, `docs/missing-features.md` and
  `docs/ui-philosophy.md`.
