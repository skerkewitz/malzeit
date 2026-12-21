# move-and-resize Delta

## MODIFIED Requirements

### Requirement: Move by dragging
With the Select or Lasso tool, dragging a selected object SHALL move every selected object by
the same distance, following the pointer and snapping (see `layout`). Dragging an object that is not selected SHALL first
make it the only selected object and then move it. A press and release that moves the pointer
less than 3 screen pixels SHALL NOT move anything.

#### Scenario: Move a note
- **WHEN** the user drags a note 100 pixels to the right with the Select tool
- **THEN** the note is 100 canvas units further right at 100% zoom, and still selected

#### Scenario: Move two objects
- **WHEN** a stroke and a rectangle are selected and the user drags the stroke
- **THEN** the stroke and the rectangle move together
