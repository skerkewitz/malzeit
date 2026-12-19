# Tasks

## 1. Start from the prototype

- [x] 1.1 Cherry-pick prototype commits 19c5a93 (C) and 733a35c (D) onto this branch, resolving nothing but conflicts; verify that `npm run check`, `npm run build` and `npm test` pass in `web/`
- [x] 1.2 Move the look into shared CSS custom properties in `web/src/ui/global.css` (font sizes, control height, greys, accent, radius, border, shadow) and use them in every panel; verify by screenshots of the toolbar, menu, inspector, quick bar and bottom left that they share one look

## 2. Layout, menu and board name

- [x] 2.1 Toolbar at the top centre with the keys on the buttons, Mermaid and the recognition switch, and nothing else; verify with browser tests for "Toolbar on load", "Keys on the buttons" and "Only tools in the toolbar" (`tool-selection`)
- [x] 2.2 Menu at the top left with Open, Save, Export, New board or New room and their keys; verify with browser tests for "Save from the menu", "Keys shown", "Close without choosing", "Open from the menu" (`board-export`), "From the menu" (`rooms`) and "Click the menu button" (`page-layout`)
- [x] 2.3 Board name at the top left with placeholder, renaming rules and keys; remove it from the inspector; verify with browser tests for "A board without a name", "Rename the board", "Not a change to the board" and "Typing letters and Delete" (`page-layout`)
- [x] 2.4 Zoom out, percentage, zoom in, undo and redo at the bottom left, with the zoom steps and following stopped by the buttons; verify with Vitest tests for the step function ("Between two steps", "At the limit") and browser tests for "Reset the zoom", "Zoom in with the button", "Nothing to undo" and "Undo with the button"
- [x] 2.5 Move the browser tests that used the old toolbar buttons (Open, Save, Export, Share, Leave, colours, widths, undo) to shared helpers in `web/e2e/` for the menu, the inspector and the quick bar; verify that `npm run e2e` passes for every file in `web/e2e/`, among them `files`, `export`, `rooms`, `restyle`, `notes`, `undo`, `inspector` and the `board-details` tests

## 3. Inspector

- [x] 3.1 Header with the people or "Only you", a quiet Share and collapse; collapsed, a small bar at the top right with the people, Share and the open button; verify with browser tests for "Outside a room", "In a room", "Collapse" and "Collapsed after a reload"
- [x] 3.2 Sections: style for the selection or for the active tool, diagram source, image details, Tidy up, the room's link with Copy, New room and Leave, and the hint; verify with browser tests for "A rectangle selected", "The pen active", "The note tool active", "Nothing selected", "Room buttons", "Copy the room link" and the existing diagram, image and Tidy up tests
- [x] 3.3 Share in the header makes a room, and in a room opens the link dialog; Leave and New room from the room section; verify with browser tests for "Share a board", "Share again in a room", "Leave", "A new room for another group" and "Someone leaves"

## 4. Quick bar

- [x] 4.1 Unit-test `web/src/ui/placement.ts`: bar above, below when there is no room, kept inside the board; popover right, else left, else below; verify with Vitest tests for each case
- [x] 4.2 Engine methods `boxOf`, `describe`, `restyleObjects`, `deleteObjects` and `writing`, each change one step in the history and sent like the selection's changes; verify with Vitest tests in `web/tests/` for the restyle rules the selection and the given objects share, `web/tests/engine-boundary.test.ts`, and browser tests for restyling and deleting given objects and undoing it (the engine needs a canvas, which the unit tests do not have)
- [x] 4.3 Replace the per-frame position loop with an engine event after every drawn frame; verify with a browser test where a colleague moves the selected object and the bar follows
- [x] 4.4 Quick bar contents, changes and visibility; verify with browser tests for "Select a rectangle", "No room above", "Hidden while moving", "Shapes and a text", "A note and a rectangle", "An image", "Recolour from the quick bar" and "Delete from the quick bar"
- [x] 4.5 Details popover beside the image, grip, pin and the rules for when a pinned panel goes away; fix the dead Details button (bring the pinned popover to the front) and hide a pinned bar while its objects are dragged; verify with browser tests for "Open the details", "Name in the popover", "Move the bar away", "Back to following", "Pinned details stay with the image", "Change through a pinned bar", "Unpin the bar", "Another tool" and "The object is deleted" (with two pages)
- [x] 4.6 Source editor opens beside the diagram, also from Edit source; verify with browser tests for "Beside the diagram" and "No room beside it"

## 5. Documents and record

- [x] 5.1 Write `docs/ui-philosophy.md` with the principles behind the layout (controls placed by how often they are used, keys shown, nothing covers what is being edited, quiet chrome around a white board, the inspector as the full view and the quick bar as the short one) and how to place a new control; verify by checking each principle against the built app
- [x] 5.2 Write the decision record for the layout with `python3 dev/new_adr.py`, citing the four prototypes; verify with `python3 dev/check_adr.py`
- [x] 5.3 List `docs/ui-philosophy.md` in `README.md` (layout table, and the state line if it names the toolbar) and in the documentation table of `CLAUDE.md`; verify by reading both against the files

## 6. Check it all

- [x] 6.1 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes
- [x] 6.2 The owner tries the built app: draws, styles through the quick bar and the inspector, pins a bar and a Details popover, shares into a room; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
