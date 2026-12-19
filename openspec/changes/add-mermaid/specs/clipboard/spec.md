# Spec Delta

## MODIFIED Requirements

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
Copied objects pasted into another program SHALL arrive as the texts of the copied texts and
notes and the sources of the copied Mermaid diagrams, one per line, without any data that only
malzeit reads.

#### Scenario: Paste into a chat
- **WHEN** the user copies two notes "one" and "two" and pastes into a plain text editor
- **THEN** the editor shows "one" and "two" on two lines

#### Scenario: Copy a diagram into a chat
- **WHEN** the user copies a Mermaid diagram and pastes into a plain text editor
- **THEN** the editor shows the diagram's source
