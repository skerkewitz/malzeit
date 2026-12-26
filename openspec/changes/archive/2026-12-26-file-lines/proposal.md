# Proposal

## Why

malzeit does not store boards; a Git repository is a good place for them (ADR-6J6642C7). A `.malzeit` file is one line of
JSON, so moving one box makes Git show the whole board as changed, changes by two people cannot be merged, and a text
search prints everything (issue #528).

## What Changes

- A saved file has a line for the version, for each entry of the board (grid and palette), for each object and for each
  picture, in the order they have today, and ends with a line break. It stays JSON.
- The properties of an object are written in one fixed order, whatever happened to the object before.
- A board opened from its file and saved without a change gives the same file.
- The clipboard, the browser's storage and the messages of a room stay compact.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-files`: how the text of a file is laid out.

## Impact

- `web/src/engine/format.ts`, and Save in `web/src/ui/App.svelte`.
- No new format version: older files open as before, and an older malzeit reads the new layout.
- No keys, no control, nothing in the server. The agent's tool writes no `.malzeit` files.
