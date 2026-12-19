# Proposal

## Why

Trying malzeit out means saving and opening boards again and again, and there is no way to
start over: the browser keeps the board, so a reload brings it back, and the only way to an
empty board is to select everything and delete it, which keeps the board's name. That name is
also out of reach: a board takes the name of its first save (`malzeit-2026-12-19-0004`) and
keeps it, and only opening a file changes it. In a room, the link to send is only in a dialog,
and there is no way to start a fresh room for another group of people without leaving first.

## What Changes

- With nothing selected, the inspector shows the board itself instead of the hint:
  - its name, which the user can change there; the next save uses it, and the page title
    shows it;
  - a "New board" button. When the board is not empty, malzeit first asks whether to start a
    new board, saying that what is not saved to a file is lost. The new board is empty, has a
    new undo history, no name yet (the next save names it after the date and time), and the
    view at 100% from the origin.
- In a room, the inspector also shows the room's link, as the link dialog shows it (the
  network address on the server's own machine), with a Copy button, and the button reads
  "New room": after asking, it leaves the room, whose board stays for the others and in this
  browser, and starts a new, empty room, showing its link to send.
- Clearing a room's board for everyone is not part of this change.
- A board still keeps its name from save to save, as specified now.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: with nothing selected, it shows the board's name, the new-board button, and in
  a room the room's link with a copy button.
- `board-files`: the file name can be set in the inspector; a new board can be started, after
  a question when the board is not empty.
- `rooms`: a new, empty room can be started from inside a room.

## Impact

- `web/src/ui/Inspector.svelte`: a board section for an empty selection.
- `web/src/ui/App.svelte`: renaming, starting a new board and a new room, the room's links.
- `web/src/ui/LinkDialog.svelte`: its copy helper moves to a small module both use.
- A question dialog for the new board and the new room, like `ReplaceDialog.svelte`.
- Browser tests for the board section, the new board and the new room; `README.md`.
- No change to the file format, the server or the room messages.
