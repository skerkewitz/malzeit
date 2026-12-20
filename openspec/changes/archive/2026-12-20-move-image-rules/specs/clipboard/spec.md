## ADDED Requirements

### Requirement: Copied images keep their pictures
Copying images and pasting them in another tab of malzeit, or in a room, SHALL bring their
pictures with them.

#### Scenario: Between tabs
- **WHEN** the user copies an image in one tab and pastes in another tab
- **THEN** the other tab's board shows the same picture

## MODIFIED Requirements

### Requirement: Readable outside malzeit
Copied objects pasted into another program SHALL arrive as the texts of the copied texts, notes
and shapes and the sources of the copied Mermaid diagrams, one per line, without any data that
only malzeit reads. Shapes without text, strokes, lines, arrows and images SHALL add no line.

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
