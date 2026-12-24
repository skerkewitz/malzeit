# Spec Delta

## MODIFIED Requirements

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
