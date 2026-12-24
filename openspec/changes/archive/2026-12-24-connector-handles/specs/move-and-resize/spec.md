## ADDED Requirements

### Requirement: The nearest handle of a connector
Of all handles of a selected connector in reach of the pointer, those of its ends, its control points and its segments,
a press SHALL take the nearest, and the pointer SHALL show that one. A double-click SHALL remove a control point only
where a press would take it.

#### Scenario: The start of a short arrow
- **WHEN** an arrow 10 pixels long is selected and the user presses on its start and drags it 100 pixels down
- **THEN** its start is at the new place, and its end where it was

## MODIFIED Requirements

### Requirement: Reshape a stuck connector by dragging it
Dragging the body of a single selected straight or curved connector with a stuck end SHALL make
a control point where it was grabbed, which follows the pointer, instead of moving the
connector; its ends stay where they stick. On such an elbow the drag SHALL move the segment it
was grabbed by, as that segment's handle does. A connector with no stuck end
SHALL move as a whole. For a drag that starts on a text of it, see `connector-text`.

#### Scenario: A slip on a connected arrow
- **WHEN** an arrow runs between two rectangles, the user selects it and drags it 5 pixels by a slip of the mouse
- **THEN** both ends still stick, and the arrow has a corner 5 pixels off where it was grabbed

#### Scenario: Drag a connected elbow
- **WHEN** an elbow runs from the right side of one rectangle to the left side of a lower rectangle further right, and the user selects it and drags its vertical middle segment 40 pixels to the right
- **THEN** the middle segment is 40 pixels further right and both ends still stick

#### Scenario: Drag an arrow stuck at one end
- **WHEN** an arrow runs from a rectangle to an empty spot, and the user selects it and drags its middle 50 pixels down
- **THEN** its start still sticks to the rectangle, its end stays where it was, and it runs through a new control point

#### Scenario: Drag an elbow with one turn
- **WHEN** an elbow leaves a rectangle to the right and turns down once into the top of another one, and the user selects it and drags its first segment 60 pixels up
- **THEN** both ends still stick, and it runs out of the rectangle, up, across and down into the other one
