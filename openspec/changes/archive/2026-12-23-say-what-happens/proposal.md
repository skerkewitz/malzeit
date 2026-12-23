# Proposal

## Why

Some controls do more than their name says, and a file dropped on the page either adds a picture or
replaces the board, which one cannot see before the drop (issue #268).

## What Changes

- Delete says "Delete frame and contents" when the frames alone are selected and hold something, on the
  button in the quick bar and in More, and "Delete with frame contents" when other objects are selected too.
- Lock says "Lock group" when only a part of a group is selected, since it acts on the whole group, and Unlock
  says "Unlock group" in a quick bar that is pinned to a part of one.
- The tooltip of the corners says that other corners take the meaning away, for a shape that has one.
- In a room, the tooltips of undo and redo say that they act only on one's own changes.
- While files are dragged over the page, a line beside the pointer says what the drop will do. An edge
  around the window shows when a board file would replace the board.
- What all of these do stays the same.

A page is not told the names of the files before the drop, only their types, and a board file has none.
The line therefore speaks of "a board file" and leaves open that the file may be none.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-bar`: "Actions that reach further" is new.
- `shape-meanings`: "Say that other corners take the meaning away" is new.
- `undo-history`: "Say whose changes undo takes back" is new.
- `board-files`: "Say what a drop will do" is new.

## Impact

- `web/src/ui/`, and two facts about the selection in the state of the engine. Files, rooms and the
  server do not change.
- `README.md`, `docs/ui-philosophy.md`.
