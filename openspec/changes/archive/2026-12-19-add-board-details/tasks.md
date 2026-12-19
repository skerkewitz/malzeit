# Tasks

## 1. The board in the inspector

- [x] 1.1 Move the copy helper of `LinkDialog.svelte` into `web/src/ui/copy.ts` and use it there; verify that the existing browser tests of the link dialog still pass
- [x] 1.2 Show the board section in the inspector when nothing is selected: the name field labelled "Board name" with the next save's name as placeholder, and the new-board button; renaming trims, sets or clears the name, keeps it in the browser, and changes neither the history nor the unsaved mark; verify with browser tests for "Nothing selected", "A board without a name", "Rename the board" (file name and page title), that renaming adds no undo step, and that keys typed in the field reach no tool
- [x] 1.3 In a room, show the room's links in the board section, each with a Copy button; verify with a browser test for "Copy the room link" that reads the clipboard

## 2. New board and new room

- [x] 2.1 Add `ConfirmDialog.svelte` and start a new board after it when the board is not empty: empty board, new history, no name, not unsaved, view at 100% from the origin, kept by the browser; verify with browser tests for "Start over", "Cancel", "After a reload", "An empty board", and the "Saved again" scenario of board-files
- [x] 2.2 In a room, the button reads "New room" and, after the question, leaves the room and starts a new empty one with the link dialog; verify with a two-page browser test for "A new room for another group" and one for "Cancel"

## 3. Documents and verification

- [x] 3.1 Describe the board section, New board and New room in `README.md`; verify by reading it against the built app
- [x] 3.2 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes

## Workflow follow-up

- Archive this change with `openspec-archive-change` in the add-images pull request, after add-images is archived, before the pull request is merged.
