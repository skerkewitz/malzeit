# Spec Delta

## MODIFIED Requirements

### Requirement: Escape gives up a drag
Escape while a drag on the board is going on SHALL give it up, whatever the tool: the board, the selection and the view SHALL be
as they were when the button went down. This SHALL hold wherever the focus is and whichever other keys are
held. The viewing page (see `page-layout`) SHALL take no notice of the key.

#### Scenario: Give up drawing
- **WHEN** the user draws a rectangle, a line, an arrow or a frame, presses Escape before letting go, moves on and lets go
- **THEN** the board is empty and the tool still active, and the next drag draws

#### Scenario: Give up placing a note
- **WHEN** the user presses on the board with the note or text tool, presses Escape and lets go
- **THEN** nothing opens for writing, and the board is empty

#### Scenario: Give up moving
- **WHEN** a note is selected, and the user drags a rectangle with an arrow stuck to it and presses Escape before letting go
- **THEN** the rectangle and the arrow are where they were, and the note is selected again

#### Scenario: Give up reshaping
- **WHEN** the user drags a corner of a rectangle, the end, a control point or the text of a line, a segment of an elbow, the side of a text or a corner of a polygon, and presses Escape
- **THEN** the object is as it was before the drag

#### Scenario: Give up selecting
- **WHEN** a rectangle is selected, and the user draws a box or a lasso around a note and presses Escape before letting go
- **THEN** only the rectangle is selected

#### Scenario: Give up an arrow from a connect dot
- **WHEN** the user drags from a connect dot of a rectangle to another rectangle and presses Escape before letting go
- **THEN** there is no arrow, no menu opens, and the first rectangle is selected

#### Scenario: Give up beside the source editor
- **WHEN** the source editor of a diagram is open with the focus in it, and the user drags the diagram and presses Escape before letting go
- **THEN** the diagram is where it was, and the editor is still open
