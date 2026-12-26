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
a diagram, and other text a text object in the selected colour and size. Both SHALL be placed as
pasted objects are: centred under the pointer when the pointer is over the canvas, otherwise in the
middle of the canvas. The new object SHALL be selected, unless the user went on meanwhile (see
"What is ready late").

#### Scenario: Paste a word
- **WHEN** the clipboard holds the text "deadline" copied from another program and the user presses Ctrl+V over the canvas
- **THEN** a text "deadline" appears centred under the pointer

#### Scenario: Paste Mermaid from a wiki
- **WHEN** the clipboard holds "graph TD" and "A --> B" on two lines, copied from another program, and the user presses Ctrl+V over the canvas
- **THEN** a Mermaid diagram with the boxes A and B appears under the pointer and is selected

#### Scenario: Text that only starts like Mermaid
- **WHEN** the clipboard holds "graph paper is cheaper" and the user presses Ctrl+V over the canvas
- **THEN** a text "graph paper is cheaper" appears centred under the pointer

#### Scenario: The same words from the board and from a mail
- **WHEN** the user pastes two lines of a mail, copies the new text on the board and pastes again with the pointer in the same place
- **THEN** both texts have their middle under the pointer

#### Scenario: Paste with the pointer off the board
- **WHEN** the clipboard holds the text "deadline" and the user presses Ctrl+V with the pointer over the toolbar
- **THEN** the text's middle is in the middle of the canvas

### Requirement: Readable outside malzeit
Copied objects pasted into another program SHALL arrive as the texts of the copied texts, notes,
shapes and connectors, the names of the copied frames and the sources of the copied Mermaid diagrams, one per line, those of a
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

#### Scenario: Copy a frame into a chat
- **WHEN** the user copies a frame named "Login" that holds a note "one" and pastes into a plain text editor
- **THEN** the editor shows "Login" and "one" on two lines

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

### Requirement: What is ready late
Pasted text that Mermaid is asked about, pasted and dropped pictures, new Mermaid diagrams and conversions are ready
a moment after the user asked for them. When the user is in the middle of something by then, or has picked another
tool, changed the selection or changed the board since, what comes SHALL be added where it was asked for, and SHALL
leave the tool, the selection, the view, the keyboard focus and what the user is doing as they are. Otherwise it SHALL
be selected.

#### Scenario: Write a note while pasted text is on its way
- **WHEN** the user pastes "two words", opens a new note at once and types while the text arrives
- **THEN** the note stays open and has everything that was typed, and the text is where it was pasted

#### Scenario: Draw a polygon while pasted text is on its way
- **WHEN** the user pastes "two words" and has set two corners of a polygon when the text arrives
- **THEN** the text is added and the polygon goes on with its two corners

#### Scenario: Pick a tool while a picture is on its way
- **WHEN** the user drops a picture and picks the shape tool before it is ready
- **THEN** the image is added without being selected and the shape tool stays active

#### Scenario: Two pastes on their way
- **WHEN** the user pastes two texts one right after the other and does nothing else
- **THEN** both are added, and the second is selected with the Select tool active

### Requirement: What is ready during a drag
What is ready late during a drag or a stroke SHALL be added when that ends, also when it is given up.

#### Scenario: Drag while pasted text is on its way
- **WHEN** the user pastes "two words" and is dragging a rectangle when the text arrives
- **THEN** the rectangle follows the pointer to where it is let go and stays selected, and then the text is where it was pasted

#### Scenario: Start a stroke after pasting a picture
- **WHEN** the user pastes a screenshot and is drawing a stroke when it is ready
- **THEN** the board has the stroke and the image, and the pen is still active

### Requirement: What is ready late for another board
When another board was opened or a room was joined before something pasted or inserted was ready, it SHALL NOT be added
there, and a message SHALL say so.

#### Scenario: Open a file while a picture is on its way
- **WHEN** the user pastes a picture and opens a board file before it is ready
- **THEN** the opened board does not have the picture, and a message says that it was not added

### Requirement: A style that is ready late
A look chosen for diagrams, and a pasted style with a look, wait until Mermaid has drawn the diagrams in it. The whole
style SHALL then be applied as one change of its own, and during a drag or a stroke when that ends, also when it is
given up. It SHALL leave the tool, the selection, an open field and what the user is doing as they are.

#### Scenario: Drag while a look is on its way
- **WHEN** the user chooses the look Mermaid for a diagram and is dragging the diagram when it is drawn
- **THEN** the diagram has the look where it is let go, and undo takes back first the look and then the move

#### Scenario: Draw while a pasted style is on its way
- **WHEN** the user pastes the style of a red rectangle and a diagram onto others and is drawing a stroke when it is ready
- **THEN** after the stroke the other rectangle is red and the other diagram has the look, in one step, and the pen is still active

### Requirement: What a late style is applied to
A style that is ready late SHALL be applied to the objects as they are by then, without those that were deleted or
locked meanwhile. Of several styles for the same object, the one asked for last SHALL win. When another board is open
by then, the style SHALL NOT be applied there.

#### Scenario: Two looks on their way
- **WHEN** the user chooses the look Mermaid for a diagram in Board and pastes the look Board onto it before the first is drawn
- **THEN** the diagram ends in the look Board

#### Scenario: Others change diagrams while a look is on its way
- **WHEN** Anna chooses a look for three diagrams in a room, and while she draws a stroke Stefan changes the source of one, deletes one and locks one
- **THEN** after the stroke the first has the look at the size of its new source, the second stays deleted and the third keeps its look

#### Scenario: Open a file while a look is on its way
- **WHEN** the user chooses a look for a diagram and opens a file with the same diagram before it is drawn
- **THEN** the diagram of the opened board keeps its look

### Requirement: Copies keep their links
In pasted and duplicated objects, a link to an object that was copied with them (see "Links on the board" in `formatted-text`) SHALL lead to its
copy. Any other link SHALL stay as it is, and so SHALL text in code.

#### Scenario: Copy a note with its target
- **WHEN** a note has a link to a frame, and the user selects both and presses Ctrl+D
- **THEN** the link in the new note leads to the new frame, and the one in the first note to the first frame

#### Scenario: Copy a note alone
- **WHEN** a note has a link to a frame, and the user copies the note alone and pastes it on the same board
- **THEN** the link in the copy leads to the same frame
