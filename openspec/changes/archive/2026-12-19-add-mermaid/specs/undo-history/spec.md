# Spec Delta

## ADDED Requirements

### Requirement: Diagram changes in the history
Adding a Mermaid diagram SHALL be one change that can be undone, and so SHALL one editing
session of its source: from the first change in the inspector or the source editor until the
text box is left or the editor is closed, however often the diagram was redrawn in between.

#### Scenario: Undo a source edit
- **WHEN** the user opens the source editor on a diagram "A --> B", adds two lines, closes the editor and undoes
- **THEN** the diagram shows "A --> B" again, in one step

#### Scenario: Undo inserting
- **WHEN** the user presses `M`, closes the editor and undoes
- **THEN** the diagram is gone
