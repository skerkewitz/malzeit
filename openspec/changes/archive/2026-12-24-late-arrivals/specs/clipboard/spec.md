## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Paste text from other programs
Plain text pasted from another program SHALL become a Mermaid diagram when Mermaid reads it as
a diagram, centred under the pointer when the pointer is over the canvas, otherwise in the
middle of the canvas. Other text SHALL become a text object in the selected colour and size,
with its top left corner under the pointer when the pointer is over the canvas, otherwise in
the middle of the canvas. The new object SHALL be selected, unless the user went on meanwhile (see
"What is ready late").

#### Scenario: Paste a word
- **WHEN** the clipboard holds the text "deadline" copied from another program and the user presses Ctrl+V over the canvas
- **THEN** a text "deadline" appears at the pointer

#### Scenario: Paste Mermaid from a wiki
- **WHEN** the clipboard holds "graph TD" and "A --> B" on two lines, copied from another program, and the user presses Ctrl+V over the canvas
- **THEN** a Mermaid diagram with the boxes A and B appears under the pointer and is selected

#### Scenario: Text that only starts like Mermaid
- **WHEN** the clipboard holds "graph paper is cheaper" and the user presses Ctrl+V over the canvas
- **THEN** a text "graph paper is cheaper" appears at the pointer
