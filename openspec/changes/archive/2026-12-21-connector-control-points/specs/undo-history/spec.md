## RENAMED Requirements

- FROM: `### Requirement: One change for a bend`
- TO: `### Requirement: One change for reshaping a connector`

## MODIFIED Requirements

### Requirement: One change for reshaping a connector
Dragging a connector's segment handle, control point or elbow handle, or reshaping it by
dragging its body, from pressing to releasing, SHALL be one change. Removing a control point
SHALL be one change.

#### Scenario: Undo a bend
- **WHEN** the user drags the segment handle of a straight arrow aside and presses Ctrl+Z
- **THEN** the arrow is straight again

#### Scenario: Undo removing a point
- **WHEN** the user double-clicks the control point of an arrow and presses Ctrl+Z
- **THEN** the arrow runs through the point again

#### Scenario: Undo a slip
- **WHEN** an arrow runs between two rectangles, the user drags its body aside and presses Ctrl+Z
- **THEN** the arrow is straight again and still sticks to both rectangles
