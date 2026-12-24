# Proposal

## Why

Three small things say or do something else than the user expects:

- Ctrl+G passes over frames without a word (issue #395). With a frame and a note nothing happens, and with a frame and
  two notes the frame stays behind when the group is moved.
- Text from another program is pasted with its corner under the pointer, everything else with its middle (issue #397).
- One kind of object is "Note" in the toolbar and "Sticky note" once it is selected (issue #398).

## What Changes

- Ctrl+G and Group still group only what is no frame, and a notice says that frames cannot be grouped and were left out,
  or that nothing was grouped because of it.
- Pasted text is centred under the pointer, and in the middle of the canvas when the pointer is elsewhere.
- The interface says "Note" and "notes" everywhere.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `arranging`: frames are not grouped, and a notice says so.
- `quick-bar`: Group counts the objects without the frames among them, as it does today.
- `clipboard`: where pasted text goes.
- `sticky-notes`: the name in the interface.
- `inspector`, `connect-from-dots`, `shapes-to-mermaid`: the name where they quote it.

## Impact

`web/src/engine/arrange.ts`, `engine.ts` and `boardClipboard.ts`, three names in `web/src/`, and the README. The file format,
the server and the agent's tool do not change: the tool prints an object's type, not the interface's name.
There is no design document, as nothing about the structure changes.
