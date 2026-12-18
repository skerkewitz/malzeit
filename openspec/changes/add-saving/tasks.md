# Tasks

## 1. Format

- [x] 1.1 Add `format.ts` with the format version, `serializeBoard` and `parseBoard` (errors `not-malzeit`, `newer`, `invalid`; duplicate ids refused; bindings to missing ids dropped), and move the object check out of `clipboard.ts` into it; verify with Vitest tests for a round trip of every object type, each error, duplicate ids and dropped bindings, and that the clipboard tests still pass

## 2. Saving

- [x] 2.1 Add `finishWriting()` and `onBoardChange(listener)` to the engine (called after every recorded change, undo and redo, not for live steps of a drag); verify with a browser test that a listener in the `?test` hook counts one call per stroke and per undo, and none while dragging
- [x] 2.2 Add `files.ts` (download through a blob and `<a download>`, the file name from the last file or the local date and time), the Save button and Ctrl+S in the capture phase (also while writing, finishing the field first; nothing during a drag); verify with Vitest tests for the file name and browser tests for the `board-files` scenarios "Save with the key", "Save while writing", "Everything comes back" (saving half) and "New board" with a fixed clock
- [x] 2.3 Write the decision record with `python3 dev/new_adr.py` (boards are saved as files through the browser and kept in its `localStorage`; the server stores no boards for now), and describe saving in `README.md`; verify with `python3 dev/check_adr.py`

## 3. Opening

- [x] 3.1 Add `load(objects)`, `showAll()`, `getView()` and `setView(view)` to the engine; add the Open button, Ctrl+O, the hidden file input, dropping a file on the board, and the messages for refused files; verify with browser tests for "Open with the button", "Drop a file", "Everything comes back", "Opened board" (file name), "A picture", "A newer format", "A small board" and "A large board"
- [x] 3.2 Track the board's name and unsaved changes in `App.svelte`, ask with a `<dialog>` before replacing unsaved changes, set the page title, and clear the history on opening; verify with browser tests for "Cancel", "Saved board", an empty board replaced without asking, "After a change" (title) and the `undo-history` scenario "Open a file"
- [x] 3.3 Describe opening, dropping, the question and the title in `README.md`; verify that the keys and buttons it names match the browser tests

## 4. Kept in the browser

- [x] 4.1 Add `storage.ts`: write the board, name, unsaved state, view and tab id to `localStorage` 300 ms after a change, after saving and opening, and on `pagehide` (finishing an open field first); write a view change alone only when this tab wrote last; restore on start through `parseBoard`, ignoring a broken entry; verify with browser tests for "Reload", "Unsaved changes stay unsaved", "Reload right after drawing" (also with a note open), "Two tabs" and a broken entry, and turn the freehand test "a reload empties the canvas" into one that the stroke comes back and nothing can be undone
- [x] 4.2 Show the message once per page visit when `setItem` throws; verify with a browser test whose init script makes `Storage.prototype.setItem` throw ("Storage full")
- [x] 4.3 Describe in `README.md` that the board comes back after a reload in the same browser, and that each save is a new download; verify the README matches the browser tests

## 5. Trying it

- [ ] 5.1 The owner saves, opens, drops a file and reloads in the browsers used at work, and if possible from a colleague's machine over a network address; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
