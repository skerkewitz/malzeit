# clipboard

## MODIFIED Requirements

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
