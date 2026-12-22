# selection Specification

## MODIFIED Requirements

### Requirement: Enter to write
With the Select tool, Enter while exactly one note, text, shape or frame is selected SHALL open it, or
the frame's name, for writing, as a double-click on it does, and the tool SHALL stay Select. With anything else
selected, or several objects, Enter SHALL do nothing.

#### Scenario: Enter on a note
- **WHEN** a note with the text "API" is selected with the Select tool, the user presses Enter and types "s"
- **THEN** the note's text is "APIs", and after Escape the Select tool is still active

#### Scenario: Enter on a text
- **WHEN** a text is selected with the Select tool and the user presses Enter
- **THEN** the text is open for writing

#### Scenario: Enter on two notes
- **WHEN** two notes are selected and the user presses Enter
- **THEN** neither opens for writing

### Requirement: Double-click to write
With the Select tool, a double-click on a text or a note SHALL open it for writing, as a click
with the text or note tool does; a double-click on a shape, also inside one without a fill, SHALL
open its text for writing (see `shape-text`); and a double-click on a Mermaid diagram SHALL open
its source editor. One on a frame's title SHALL open its name (see `frames`). An object in a group
SHALL first be picked in it (see "Inside a group" in `arranging`). The tool SHALL stay
Select.

#### Scenario: Edit a note from Select
- **WHEN** the Select tool is active and the user double-clicks a note
- **THEN** the note opens for writing, and after Escape the Select tool is still active

#### Scenario: Edit a diagram from Select
- **WHEN** the Select tool is active and the user double-clicks a Mermaid diagram
- **THEN** the source editor opens with the diagram's source, and the diagram is selected

#### Scenario: Write in an outlined rectangle
- **WHEN** the Select tool is active and the user double-clicks in the middle of a rectangle without a fill
- **THEN** the rectangle opens for writing
