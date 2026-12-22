# Spec Delta

## MODIFIED Requirements

### Requirement: Double-click to write
With the Select tool, a double-click on a text or a note SHALL open it for writing, as a click
with the text or note tool does; on a shape, also inside one without a fill, its text (see
`shape-text`); on a Mermaid diagram its source editor, or on a mind map the mind map editor (see
`mindmap-editor`); and on a frame's title its name (see `frames`). An object in a group SHALL first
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
