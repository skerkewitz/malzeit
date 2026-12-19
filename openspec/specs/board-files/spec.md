# board-files Specification

## Purpose

Keeping a board for good and passing it on: saving it to a `.malzeit` file and opening such a
file again, with everything on it still editable.

## Requirements

### Requirement: Save to a file
Ctrl+S (Command+S on macOS) and the toolbar's Save button SHALL download the board as a
`.malzeit` file, also while a text or note is open, which is finished first. The browser's own
save-page action SHALL NOT run. Saving SHALL NOT change the board, the view or the history.

#### Scenario: Save with the key
- **WHEN** the board has a rectangle and a note and the user presses Ctrl+S
- **THEN** a `.malzeit` file is downloaded that holds the rectangle and the note

#### Scenario: Save while writing
- **WHEN** the user is writing "API" in a new note and presses Ctrl+S
- **THEN** the note is finished, and the file holds it with the text "API"

### Requirement: What a file holds
A `.malzeit` file SHALL be JSON that holds a format version and every object on the board in
drawing order, with all its properties, including the ends of lines and arrows stuck to other
objects. It SHALL NOT hold the view, the selection or the history.

#### Scenario: Everything comes back
- **WHEN** the user saves a board with a stroke, a red thick line, an ellipse, a text, a pink note and an arrow stuck to the note, and opens the file again
- **THEN** the board has the same objects in the same order, and the arrow still sticks to the note

### Requirement: File name
A saved file SHALL take the name of the file that was last opened or saved on this board, or,
for a board never opened from a file, `malzeit-` followed by the local date and time,
`YYYY-MM-DD-HHMM`, and `.malzeit`. Where the file goes and whether the browser asks SHALL be
left to the browser.

#### Scenario: New board
- **WHEN** the user saves a new board at 14:30 on 18 December 2026
- **THEN** the file is named `malzeit-2026-12-18-1430.malzeit`

#### Scenario: Opened board
- **WHEN** the user opens `architecture.malzeit`, changes it and saves
- **THEN** the file is named `architecture.malzeit`

### Requirement: Open a file
Ctrl+O (Command+O on macOS) and the toolbar's Open button SHALL let the user pick a file; a
file dropped onto the canvas SHALL be opened as well. The opened board SHALL replace the
current one, with nothing selected. The browser's own open-file action SHALL NOT run.

#### Scenario: Open with the button
- **WHEN** the board has a stroke and the user opens a file that holds two notes
- **THEN** the board has the two notes and no stroke

#### Scenario: Drop a file
- **WHEN** the user drags a `.malzeit` file from the file manager onto the canvas
- **THEN** the board shows the file's objects

### Requirement: Ask before unsaved changes are replaced
When the board has unsaved changes, opening a file SHALL first ask whether to replace them;
the board SHALL be replaced only if the user agrees. A board has unsaved changes when it was
changed after it was last saved or opened, or after the page was opened with an empty board.
An empty board SHALL be replaced without asking.

#### Scenario: Cancel
- **WHEN** the user draws a stroke, then opens a file and cancels the question
- **THEN** the stroke is still on the board and the file's objects are not

#### Scenario: Saved board
- **WHEN** the user draws a stroke, saves, and opens a file
- **THEN** the file's objects replace the stroke without a question

### Requirement: Files that cannot be opened
A file that is not a malzeit board, that a newer version of malzeit wrote, or that holds an
object malzeit cannot draw SHALL NOT be opened: a message SHALL say why, and the board SHALL
stay as it was.

#### Scenario: A picture
- **WHEN** the user opens a PNG file
- **THEN** a message says that the file is not a malzeit board, and the board is unchanged

#### Scenario: A newer format
- **WHEN** the user opens a file whose format version is higher than this malzeit knows
- **THEN** a message says that a newer malzeit wrote the file, and the board is unchanged

### Requirement: The view after opening
After a file is opened, the view SHALL show all its objects, centred, at the zoom that fits
them into the canvas with a margin but not above 100%. An empty board SHALL be shown at 100%
around the origin.

#### Scenario: A small board
- **WHEN** the user opens a file with one note
- **THEN** the note is in the middle of the canvas at 100%

#### Scenario: A large board
- **WHEN** the user opens a file whose objects span four times the canvas's width
- **THEN** all objects are visible and the zoom is below 100%

### Requirement: The page title
The page title SHALL be the board's file name without the extension, followed by "malzeit", or
"malzeit" alone for a board never saved or opened. While the board has unsaved changes, the
title SHALL start with a mark.

#### Scenario: After a change
- **WHEN** the user opens `architecture.malzeit` and draws a stroke
- **THEN** the title shows "architecture" with the unsaved mark, and after Ctrl+S without it

### Requirement: Open a file in a room
In a room, opening a file SHALL always ask first whether to replace the board for everyone in
the room, also when the board has no unsaved changes; on agreement, the file's objects SHALL
replace the room's board on every board in the room. Saving in a room SHALL work as outside a
room and SHALL change nothing for the others.

#### Scenario: Replace for everyone
- **WHEN** Anna and Stefan are in a room with a stroke, and Anna opens a file with two notes and agrees
- **THEN** both boards have the two notes and no stroke

#### Scenario: Cancel in a room
- **WHEN** Anna opens a file in a room and cancels the question
- **THEN** the room's board is unchanged on both boards
