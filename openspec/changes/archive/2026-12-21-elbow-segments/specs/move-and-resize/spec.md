## MODIFIED Requirements

### Requirement: Shape a connector with control points
When a single straight or curved connector is selected, dragging the handle in the middle of a
segment SHALL make a new control point there that follows the pointer, dragging a control
point's handle SHALL move that point, and a double-click on it SHALL remove the point. A click
without a drag SHALL change nothing.
An elbow is shaped by its segments instead (see "Shape an elbow by its segments"). Resizing a
selection SHALL scale the control points and the elbow's segments with it.

#### Scenario: Bend a straight arrow
- **WHEN** a straight arrow is selected and the user drags the handle in its middle 80 pixels to one side
- **THEN** the arrow runs in two straight segments through a control point 80 pixels off the straight line, with a sharp corner there

#### Scenario: A second point
- **WHEN** a straight arrow has one control point, and the user drags the handle of the segment between that point and its end 60 pixels to one side
- **THEN** the arrow runs through two control points in three straight segments

#### Scenario: Move a point
- **WHEN** a connector with one control point is selected and the user drags that point's handle 40 pixels down
- **THEN** the point is 40 pixels lower, and the connector's ends stay where they were

#### Scenario: Remove a point
- **WHEN** a straight arrow with one control point is selected and the user double-clicks that point's handle
- **THEN** the arrow is straight again

#### Scenario: Move the middle of an elbow
- **WHEN** an elbow connector runs from left to right with a vertical middle segment, and the user drags the handle of that segment 50 pixels to the right
- **THEN** the middle segment is 50 pixels further right and both ends stay where they were

### Requirement: Where a connector's handles sit
The handle of a segment SHALL sit halfway along the part of the segment that is drawn, and SHALL
be left out on a segment shorter than 32 screen pixels, but not on an elbow's inner segments,
which show theirs however short they are.

#### Scenario: Handles on a short segment
- **WHEN** a straight arrow 200 pixels long has a control point 20 pixels from its end, and the arrow is selected
- **THEN** its long segment shows a segment handle and the 20-pixel segment shows none

### Requirement: Reshape a stuck connector by dragging it
Dragging the body of a single selected straight or curved connector with a stuck end SHALL make
a control point where it was grabbed, which follows the pointer, instead of moving the
connector; its ends stay where they stick. On such an elbow the drag SHALL move the segment it
was grabbed by, as that segment's handle does. A connector with no stuck end SHALL move as a
whole.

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

### Requirement: Shape an elbow by its segments
When a single elbow is selected, each of its segments SHALL have a handle that moves the segment
across, horizontal ones up and down, vertical ones sideways, while the ends stay and every
segment stays horizontal or vertical. Moving the first or last segment SHALL add the segments
that lead from the end to it. A click without a drag SHALL change nothing.

#### Scenario: Around a box in the way
- **WHEN** an elbow runs straight from one rectangle to another through a box between them, and the user drags its handle up above the box
- **THEN** it runs out of the first rectangle, up, across above the box, down and into the second one, in five segments

#### Scenario: The first segment of a free elbow
- **WHEN** an elbow with no stuck end runs right, down and right, and the user drags the handle of its first segment 60 pixels up
- **THEN** it goes up from its start and then runs as before from there, in four segments

### Requirement: Join an elbow's segments
A segment of an elbow moved within 6 screen pixels of the line of a parallel neighbour SHALL line
up with it, and when it is let go there the two SHALL be one segment, without the ones between
them.

#### Scenario: Back to three segments
- **WHEN** the user has dragged the first segment of a stuck elbow up, and drags it back down to 4 pixels from where it was
- **THEN** the elbow runs as it did before the first drag
