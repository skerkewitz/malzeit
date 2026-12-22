# Spec Delta

## ADDED Requirements

### Requirement: A row of diagram types
The Mermaid button and its small arrow SHALL open a second row below the toolbar, in the place of
the active tool's row, with the diagram types Flowchart, Mind map, Sequence, State, Class and Entity
relationship, each with its name. A click on a type SHALL insert a diagram of it (see
`mermaid-diagrams`) and close the row. Opening the row SHALL NOT change the active tool, and the
button SHALL look pressed while it is open.

#### Scenario: Open the diagram types
- **WHEN** the pen is active and the user clicks the Mermaid button
- **THEN** the row shows the six diagram types in place of the pen's choices, and the pen is still active

### Requirement: Close the row of diagram types
A second click on the Mermaid button, Escape, a press on the board and picking a tool SHALL close the
row of diagram types without inserting anything. The active tool's own row SHALL then show again.

#### Scenario: Close the diagram types with Escape
- **WHEN** the row of diagram types is open over the pen's row and the user presses Escape
- **THEN** the pen's row shows again and no diagram was added
