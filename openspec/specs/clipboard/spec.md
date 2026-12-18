# clipboard Specification

## Purpose

Duplicating parts of a sketch and moving them between boards and tabs through the system
clipboard, and bringing text in from other programs.

## Requirements

### Requirement: Copy and cut
Ctrl+C SHALL copy the selected objects to the system clipboard. Ctrl+X SHALL copy them and
remove them from the board. Command SHALL work in place of Ctrl on macOS.

#### Scenario: Cut a note
- **WHEN** a note is selected and the user presses Ctrl+X
- **THEN** the note is gone from the board, and Ctrl+V brings a copy of it back

### Requirement: Paste objects
Pasting objects from the clipboard SHALL add new copies of them, placed with the centre of
their bounds under the pointer when the pointer is over the canvas, otherwise in the middle of
the window. The pasted objects SHALL be selected and the Select tool active. Pasting SHALL work
with Ctrl+V and with any other way the system pastes into the page, such as the Windows
clipboard history (Windows+V).

#### Scenario: Paste twice
- **WHEN** the user copies a rectangle and pastes twice at different pointer positions
- **THEN** the board has three rectangles of the same size, two of them centred where the pointer was

#### Scenario: Between tabs
- **WHEN** the user copies a note in one tab of malzeit and pastes in another tab
- **THEN** the other tab's board has a copy of the note with the same text and colour

### Requirement: Copies keep their connections
Lines and arrows SHALL stay connected to objects that were copied with them; connections to
objects that were not copied SHALL be dropped in the copy.

#### Scenario: Copy a connected pair
- **WHEN** the user copies a rectangle and an arrow stuck to it and pastes
- **THEN** the pasted arrow is stuck to the pasted rectangle

### Requirement: Paste text from other programs
Plain text pasted from another program SHALL become a text object in the selected colour and
size, with its top left corner under the pointer when the pointer is over the canvas,
otherwise in the middle of the window. It SHALL be selected.

#### Scenario: Paste a word
- **WHEN** the clipboard holds the text "deadline" copied from another program and the user presses Ctrl+V over the canvas
- **THEN** a text "deadline" appears at the pointer

### Requirement: Readable outside malzeit
Copied objects pasted into another program SHALL arrive as the texts of the copied texts and
notes, one per line, without any data that only malzeit reads.

#### Scenario: Paste into a chat
- **WHEN** the user copies two notes "one" and "two" and pastes into a plain text editor
- **THEN** the editor shows "one" and "two" on two lines

### Requirement: Paste while writing
While a text or note is open for writing, pasting SHALL insert the clipboard's text into it and
SHALL NOT add objects to the board.

#### Scenario: Paste into a note
- **WHEN** the user is writing in a note and pastes the text "later"
- **THEN** "later" is part of the note's text and the board has no new object
