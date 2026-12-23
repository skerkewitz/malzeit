## MODIFIED Requirements

### Requirement: Diagram changes in the history
Adding a Mermaid diagram SHALL be one change that can be undone, and so SHALL one editing
session of its source: from the first change in the inspector or the source editor until the
text box is left or the editor is closed, however often the diagram was redrawn in between. When the
diagram itself is changed during the session, such as moved, that change SHALL be a step of its own, and
what was typed before and after it one step each.

#### Scenario: Undo a source edit
- **WHEN** the user opens the source editor on a diagram "A --> B", adds two lines, closes the editor and undoes
- **THEN** the diagram shows "A --> B" again, in one step

#### Scenario: Undo inserting
- **WHEN** the user presses `M`, closes the editor and undoes
- **THEN** the diagram is gone

#### Scenario: Undo a move during an edit
- **WHEN** the user types in the source editor, moves the diagram, types again, closes the editor and undoes three times
- **THEN** the typing after the move, the move and the typing before it are taken back, one with each undo
