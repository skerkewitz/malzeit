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
the canvas. The pasted objects SHALL be selected and the Select tool active. Pasting SHALL work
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
Plain text pasted from another program SHALL become a Mermaid diagram when Mermaid reads it as
a diagram, centred under the pointer when the pointer is over the canvas, otherwise in the
middle of the canvas. Other text SHALL become a text object in the selected colour and size,
with its top left corner under the pointer when the pointer is over the canvas, otherwise in
the middle of the canvas. The new object SHALL be selected.

#### Scenario: Paste a word
- **WHEN** the clipboard holds the text "deadline" copied from another program and the user presses Ctrl+V over the canvas
- **THEN** a text "deadline" appears at the pointer

#### Scenario: Paste Mermaid from a wiki
- **WHEN** the clipboard holds "graph TD" and "A --> B" on two lines, copied from another program, and the user presses Ctrl+V over the canvas
- **THEN** a Mermaid diagram with the boxes A and B appears under the pointer and is selected

#### Scenario: Text that only starts like Mermaid
- **WHEN** the clipboard holds "graph paper is cheaper" and the user presses Ctrl+V over the canvas
- **THEN** a text "graph paper is cheaper" appears at the pointer

### Requirement: Readable outside malzeit
Copied objects pasted into another program SHALL arrive as the texts of the copied texts, notes,
shapes and connectors and the sources of the copied Mermaid diagrams, one per line, those of a
connector from its start to its end, without any data that
only malzeit reads. Shapes and connectors without text, strokes and images SHALL add no line.

#### Scenario: Paste into a chat
- **WHEN** the user copies two notes "one" and "two" and pastes into a plain text editor
- **THEN** the editor shows "one" and "two" on two lines

#### Scenario: Copy a diagram into a chat
- **WHEN** the user copies a Mermaid diagram and pastes into a plain text editor
- **THEN** the editor shows the diagram's source

#### Scenario: Copy labelled shapes into a chat
- **WHEN** the user copies a rectangle holding "API", a diamond holding "ok?" and an empty ellipse, and pastes into a plain text editor
- **THEN** the editor shows "API" and "ok?" on two lines

#### Scenario: An image in the copy
- **WHEN** the user copies a note "one" and an image and pastes into a plain text editor
- **THEN** the editor shows only "one"

#### Scenario: Copy a labelled arrow into a chat
- **WHEN** the user copies an arrow with "1" at its start, "reads" on its line and "n" at its end, and pastes into a plain text editor
- **THEN** the editor shows "1", "reads" and "n" on three lines

### Requirement: Paste while writing
While a text or note is open for writing, pasting SHALL insert the clipboard's text into it and
SHALL NOT add objects to the board.

#### Scenario: Paste into a note
- **WHEN** the user is writing in a note and pastes the text "later"
- **THEN** "later" is part of the note's text and the board has no new object

### Requirement: Copied images keep their pictures
Copying images and pasting them in another tab of malzeit, or in a room, SHALL bring their
pictures with them.

#### Scenario: Between tabs
- **WHEN** the user copies an image in one tab and pastes in another tab
- **THEN** the other tab's board shows the same picture

### Requirement: Duplicate
Ctrl+D (Command+D on macOS) SHALL add copies of the selected objects 40 board units to the right
of the selection's bounds, as one change that one undo removes. The copies SHALL be selected and
the Select tool active. Copies keep their connections as pasted copies do, an image's copy SHALL
use the same picture, and the system clipboard SHALL NOT change. The board SHALL take Ctrl+D with
nothing selected too, doing nothing, and SHALL leave it to a text being written.

#### Scenario: Duplicate a rectangle
- **WHEN** a rectangle is selected and the user presses Ctrl+D
- **THEN** the board has two rectangles of the same size, the copy 40 units to the right of the original, and only the copy is selected

#### Scenario: Duplicate twice makes a row
- **WHEN** a rectangle is selected and the user presses Ctrl+D twice
- **THEN** the board has three rectangles side by side with gaps of 40 units, and the last one is selected

#### Scenario: Duplicate a connected pair
- **WHEN** a rectangle and an arrow stuck to it are selected and the user presses Ctrl+D
- **THEN** the copy of the arrow is stuck to the copy of the rectangle

#### Scenario: Undo a duplicate
- **WHEN** the user duplicates two notes and presses Ctrl+Z
- **THEN** both copies are gone and the originals are unchanged

#### Scenario: Duplicate leaves the clipboard
- **WHEN** the user copies a note, selects a rectangle, presses Ctrl+D and then Ctrl+V
- **THEN** the paste adds a note, not a rectangle

#### Scenario: Duplicate an image
- **WHEN** an image is selected and the user presses Ctrl+D
- **THEN** the copy shows the same picture and the board's file stores the picture once

#### Scenario: Ctrl+D with nothing selected
- **WHEN** nothing is selected and the user presses Ctrl+D on the board
- **THEN** the board does not change and the browser does not handle the key

#### Scenario: Ctrl+D while writing
- **WHEN** the user is writing in a note and presses Ctrl+D
- **THEN** no object is added and the note is still open for writing

### Requirement: Copies keep their groups
Pasted and duplicated objects SHALL be in groups of their own, as their originals were, for every
group that was copied whole; a group copied in part SHALL be left out. Copies SHALL NOT be locked.

#### Scenario: Duplicate a group
- **WHEN** a group of a rectangle and a note is selected, the user presses Ctrl+D and then clicks the copy of the note
- **THEN** the copies of both are selected, and the originals are not

#### Scenario: Paste a locked object
- **WHEN** a locked note is selected, the user copies it and pastes it elsewhere
- **THEN** the copy can be moved, and the original is still locked
