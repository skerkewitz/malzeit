## MODIFIED Requirements

### Requirement: Double-click to write
With the Select tool, a double-click SHALL open a text or a note for writing, as a click with its
tool does; the text of a shape, also inside one without a fill (see `shape-text`); a text of a
connector (see `connector-text`); a Mermaid diagram's source editor, or a mind map's editor (see
`mindmap-editor`); and a frame's name on its title (see `frames`). An object in a group SHALL first
be picked in it (see "Inside a group" in `arranging`). The tool SHALL stay Select.

#### Scenario: Edit a note from Select
- **WHEN** the Select tool is active and the user double-clicks a note
- **THEN** the note opens for writing, and after Escape the Select tool is still active

#### Scenario: Edit a diagram from Select
- **WHEN** the Select tool is active and the user double-clicks a Mermaid diagram
- **THEN** the source editor opens with the diagram's source, and the diagram is selected

#### Scenario: Write in an outlined rectangle
- **WHEN** the Select tool is active and the user double-clicks in the middle of a rectangle without a fill
- **THEN** the rectangle opens for writing

#### Scenario: Edit a mind map from Select
- **WHEN** the Select tool is active and the user double-clicks the node "Food" of a mind map
- **THEN** the mind map editor opens on the board with "Food" selected, and no source editor opens

### Requirement: Enter to write
With the Select tool, Enter while exactly one note, text, shape, connector or frame is selected SHALL open it, or
the frame's name, for writing, as a double-click on it does, of a connector the text on its line, and the tool SHALL stay Select. With anything else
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

#### Scenario: Enter on an arrow
- **WHEN** an arrow is selected with the Select tool, the user presses Enter and types "reads"
- **THEN** "reads" is the text on the arrow's line
