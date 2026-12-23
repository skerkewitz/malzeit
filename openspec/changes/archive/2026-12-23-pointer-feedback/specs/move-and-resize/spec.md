## MODIFIED Requirements

### Requirement: Move the end of a line or arrow
When a single line or arrow is selected, dragging the handle on one of its ends SHALL move that
end and leave the other one where it is. Shift SHALL turn the line in steps of 45°. The handle of an end
that sticks inside an object SHALL be where the line is seen to end, with a small dot where it sticks. A press
within 12 screen pixels of an end's handle SHALL take it, unless another handle is nearer. A click without a
drag SHALL change nothing.

#### Scenario: Longer arrow
- **WHEN** an arrow is selected and the user drags its end handle 100 pixels further
- **THEN** the arrow's start stays and its end is at the new place, with the head there

#### Scenario: Take an arrow off a centre
- **WHEN** an arrow runs from the centre of one circle to the centre of another, and the user selects it and drags its head to an empty place
- **THEN** its end is at that place and no longer sticks, and its start still does

#### Scenario: A click on the head
- **WHEN** an arrow that ends at the centre of a circle is selected and the user clicks its head
- **THEN** its end still sticks at the centre

### Requirement: Reshape a stuck connector by dragging it
Dragging the body of a single selected straight or curved connector with a stuck end SHALL make
a control point where it was grabbed, which follows the pointer, instead of moving the
connector; its ends stay where they stick. On such an elbow the drag SHALL move the segment it
was grabbed by, as that segment's handle does. A connector with no stuck end
SHALL move as a whole.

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

## ADDED Requirements

### Requirement: The first press selects a stuck connector
A press on the line of a connector with a stuck end that is not selected SHALL only select it, whatever the
mouse does before the release. A drag that starts on its text SHALL slide the text at once.

#### Scenario: A slip while selecting
- **WHEN** an arrow runs between two rectangles and is not selected, and the user presses on it and moves 5 pixels before the release
- **THEN** the arrow is selected and runs as before
