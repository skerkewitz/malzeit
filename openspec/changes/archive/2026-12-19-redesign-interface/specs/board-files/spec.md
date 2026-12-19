## MODIFIED Requirements

### Requirement: Save to a file
Ctrl+S (Command+S on macOS) and Save in the menu (see `page-layout`) SHALL download the board as
a `.malzeit` file, also while a text or note is open, which is finished first. The browser's own
save-page action SHALL NOT run. Saving SHALL NOT change the board, the view or the history.

#### Scenario: Save with the key
- **WHEN** the board has a rectangle and a note and the user presses Ctrl+S
- **THEN** a `.malzeit` file is downloaded that holds the rectangle and the note

#### Scenario: Save while writing
- **WHEN** the user is writing "API" in a new note and presses Ctrl+S
- **THEN** the note is finished, and the file holds it with the text "API"

### Requirement: File name
A saved file SHALL take the board's name: the name given at the top left (see `page-layout`),
or else the name of the file that was last opened or saved on this board, or, for a board never
opened from a file, saved or named, `malzeit-` followed by the local date and time,
`YYYY-MM-DD-HHMM`, and `.malzeit`. Where the file goes and whether the browser asks SHALL be
left to the browser.

#### Scenario: New board
- **WHEN** the user saves a new board at 14:30 on 18 December 2026
- **THEN** the file is named `malzeit-2026-12-18-1430.malzeit`

#### Scenario: Opened board
- **WHEN** the user opens `architecture.malzeit`, changes it and saves
- **THEN** the file is named `architecture.malzeit`

#### Scenario: Saved again
- **WHEN** the user saved a new board at 00:04 and saves it again at 19:27
- **THEN** the second file is named like the first, `malzeit-2026-12-19-0004.malzeit`

### Requirement: Open a file
Ctrl+O (Command+O on macOS) and Open in the menu (see `page-layout`) SHALL let the user pick a
file; a `.malzeit` file dropped onto the canvas SHALL be opened as well, while a picture file
dropped onto the canvas SHALL become an image (see `images`). The opened board SHALL replace the
current one, with nothing selected. The browser's own open-file action SHALL NOT run.

#### Scenario: Open with the button
- **WHEN** the board has a stroke and the user opens a file that holds two notes
- **THEN** the board has the two notes and no stroke

#### Scenario: Drop a file
- **WHEN** the user drags a `.malzeit` file from the file manager onto the canvas
- **THEN** the board shows the file's objects

#### Scenario: Drop a picture
- **WHEN** the board has a stroke and the user drags a PNG file onto the canvas
- **THEN** the board has the stroke and an image of the PNG

### Requirement: Start a new board
New board in the menu (see `page-layout`) SHALL replace the board with an empty one, outside a
room. When the board is not empty, malzeit SHALL first ask whether to start a new board, saying
that what is not saved to a file is lost, and SHALL start it only if the user agrees. The new
board SHALL have no name, a new undo history, no unsaved changes, and the view at 100% with the
board's origin at the top left; the browser SHALL keep it in place of the old one.

#### Scenario: Start over
- **WHEN** the board has two notes and the name "architecture", and the user clicks "New board" and agrees
- **THEN** the board is empty, Ctrl+Z brings nothing back, and the next save is named after the date and time

#### Scenario: Cancel
- **WHEN** the board has a stroke and the user clicks "New board" and cancels the question
- **THEN** the stroke is still on the board

#### Scenario: After a reload
- **WHEN** the user starts a new board and reloads the page
- **THEN** the board is empty

#### Scenario: An empty board
- **WHEN** the board is empty and the user clicks "New board"
- **THEN** no question is asked
