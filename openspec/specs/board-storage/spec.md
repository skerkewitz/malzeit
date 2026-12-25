# board-storage Specification

## Purpose

Making sure a reload or a closed tab does not lose the board: the browser keeps the current
board and gives it back when malzeit is opened again.

## Requirements

### Requirement: The board comes back
The browser SHALL keep the current board as it changes, and malzeit SHALL show it again when
the page is opened again in the same browser at the same address: the objects, the file name,
whether there were unsaved changes, and the view. The history and the selection SHALL NOT come
back.

#### Scenario: Reload
- **WHEN** the user draws a rectangle and a note and reloads the page
- **THEN** the rectangle and the note are on the board, in the same view, and there is nothing to undo

#### Scenario: Unsaved changes stay unsaved
- **WHEN** the user opens `architecture.malzeit`, draws a stroke and closes the tab, then opens malzeit again
- **THEN** the board has the stroke, and the title shows "architecture" with the unsaved mark

### Requirement: Kept without delay
A change SHALL be kept by the time the user can reload or close the page after it, including a
text or note that is open for writing at that moment.

#### Scenario: Reload right after drawing
- **WHEN** the user draws a stroke and reloads at once
- **THEN** the stroke is on the board

### Requirement: Several tabs
When malzeit is open in several tabs of the same browser, the board kept SHALL be the one of
the tab where the board changed last.

#### Scenario: Two tabs
- **WHEN** the user draws a stroke in tab A, then a rectangle in tab B, and opens malzeit in a third tab
- **THEN** the third tab shows tab B's board

### Requirement: When the browser cannot keep the board
When the browser refuses to keep the board, because its storage is full or switched off,
malzeit SHALL go on working, and SHALL say once per page visit that the board is not kept and
should be saved to a file.

#### Scenario: Storage full
- **WHEN** the browser's storage is full and the user draws a stroke
- **THEN** the stroke is drawn, and a message says to save the board to a file

### Requirement: Room boards kept apart
While the user is in a room, the browser SHALL keep the room's board as it changes, apart from
the user's own board, which SHALL stay as it was before the user shared or joined. Opening
malzeit at its own address, and leaving a room, SHALL show the user's own board. What malzeit
does with the kept copy of a room's board when the room is gone is in "A room that is gone" in
`rooms`.

#### Scenario: Own board untouched
- **WHEN** Anna has a stroke on her own board, joins a room where Stefan draws a rectangle, and then opens malzeit's own address in a new tab
- **THEN** the new tab shows Anna's stroke and no rectangle

#### Scenario: Room copy kept
- **WHEN** Anna is in a room with a note "API" and the server stops
- **THEN** the browser has kept the room's board with the note "API"

### Requirement: Pictures come back
The browser SHALL keep the pictures of the images on every board it keeps, the user's own
board and the copies of room boards, so that they come back with the board. A picture that no
kept board shows any more SHALL NOT stay in the browser.

#### Scenario: Reload with a screenshot
- **WHEN** the user pastes a screenshot and reloads the page
- **THEN** the image shows the screenshot again

#### Scenario: A room that is gone
- **WHEN** the user was in a room with a colleague's screenshot, the server restarts, and the user shares the kept copy as a new room
- **THEN** the new room's board shows the screenshot

### Requirement: Boards kept by an older malzeit
A board an older malzeit kept in the browser SHALL come back after malzeit is updated, with its
objects, name, saved state and view, as a file of that version opens (see `board-files`, "Files
of older malzeit").

#### Scenario: After an update
- **WHEN** malzeit 0.2.0 kept a board with a stroke, a rectangle and an image, and the user opens the newer malzeit at the same address
- **THEN** the board is back, the rectangle a shape, the stroke where it was and the image with its picture

### Requirement: A large board is kept
The browser SHALL keep a board of nine 4K screens full of handwriting, about 4,000 objects and
700,000 pen points, within the 5 million characters a browser keeps for a page.

#### Scenario: Nine screens of handwriting
- **WHEN** the user opens a file with nine 4K screens full of handwriting and reloads the page
- **THEN** the board is back

### Requirement: Saving and renaming in several tabs
Saving, renaming and moving the view do not change the board: in a tab whose board is older than the kept
one they SHALL leave the kept board as it is, with its own name and saved state. The name given in such a
tab SHALL stay there, and SHALL be kept with that tab's board once the board changes there. In a tab that
shows the kept board, the name and the saved state SHALL be kept, whichever tab was opened last.

#### Scenario: Save and rename in an older tab
- **WHEN** the user draws a stroke in tab A, opens tab B, draws a rectangle there and names the board "newer", then saves in tab A, names the board there "older", and opens malzeit in a third tab
- **THEN** the third tab shows the stroke and the rectangle with the name "newer"

#### Scenario: Rename in a tab with the same board
- **WHEN** the user draws a stroke in tab A, opens tab B, which shows it, and names the board "plan" in tab A
- **THEN** the browser keeps the board with the name "plan"
