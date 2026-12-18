# Proposal

## Why

Everything drawn in malzeit is lost when the page is reloaded or closed. The vision promises
that at the end of a call you save the board to continue later; without that, malzeit is only
good for throwaway sketches, and an accidental F5 loses a whole explanation.

## What Changes

- **Save**: Ctrl+S (Command+S on macOS) and a toolbar button download the board as a
  `.malzeit` file: versioned JSON with all objects (ADR-6HK9Y5RS). The file is named after the
  file that was opened, or `malzeit-<date>-<time>.malzeit`. The download goes through the
  browser, so it works for a colleague who opens the board over plain HTTP; saving over the
  same file is not possible that way, and each save is a new download.
- **Open**: Ctrl+O and a toolbar button pick a `.malzeit` file; a file dropped on the canvas
  opens too. The opened board replaces the current one. If the current board has unsaved
  changes, a dialog asks first. A file that is not a malzeit board, or that a newer malzeit
  wrote, is refused with a message and the board stays as it was. After opening, the view
  shows all objects.
- **Kept in the browser**: the board is kept in the browser's local storage as it changes and
  comes back, with its name, its unsaved state and the view, when the page is opened again.
  Files stay the way to keep a board for good and to pass it on.
- **Unsaved changes show**: the page title names the board and marks unsaved changes.
- **Undo history**: opening a board starts a new history, so Ctrl+Z cannot reach into the
  board that was replaced.

## Capabilities

### New Capabilities

- `board-files`: saving the board to a `.malzeit` file and opening one, the file's content and
  name, refusing files malzeit cannot read, the question before unsaved changes are replaced,
  and the page title.
- `board-storage`: keeping the current board in the browser so that a reload or a closed tab
  does not lose it.

### Modified Capabilities

- `undo-history`: "History lasts for the page visit" also ends when a board is opened.
- `freehand-drawing`: "Strokes last for the page visit" is removed; strokes now come back
  after a reload, as `board-storage` specifies for every object.

## Impact

- `web/src/engine/`: a board format module (the version, the check of every object, which the
  clipboard already does and will share), and engine methods to replace the board and its
  view and to report changes.
- `web/src/ui/`: Save and Open buttons, the file input, dropping files, the confirmation
  dialog, messages, the page title, and the local storage.
- `web/e2e/`: browser tests for saving (download), opening (file chooser and drop), refused
  files, the dialog and restoring after a reload. The freehand test "a reload empties the
  canvas" turns into a test that the stroke comes back.
- No change to the Python server: the file never passes through it.
- A new decision record: boards are saved as files through the browser, and the current board
  is kept in the browser's storage.
- `README.md` describes saving and opening.
