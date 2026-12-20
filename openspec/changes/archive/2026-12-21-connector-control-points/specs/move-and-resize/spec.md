## RENAMED Requirements

- FROM: `### Requirement: Bend a connector`
- TO: `### Requirement: Shape a connector with control points`

## MODIFIED Requirements

### Requirement: Shape a connector with control points
When a single straight or curved connector is selected, dragging the handle in the middle of a
segment SHALL make a new control point there that follows the pointer, dragging a control
point's handle SHALL move that point, and a double-click on it SHALL remove the point. A click
without a drag SHALL change nothing.
On an elbow, dragging its one handle SHALL move its middle segment across. Resizing a selection
SHALL scale both with it.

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
- **WHEN** an elbow connector runs from left to right with a vertical middle segment, and the user drags its bend handle 50 pixels to the right
- **THEN** the middle segment is 50 pixels further right and both ends stay where they were

## ADDED Requirements

### Requirement: Where a connector's handles sit
The handle of a segment SHALL sit halfway along the part of the segment that is drawn, and SHALL
be left out on a segment shorter than 32 screen pixels. An elbow's handle sits at the middle of
its middle segment; an elbow with only one turn has none.

#### Scenario: Handles on a short segment
- **WHEN** a straight arrow 200 pixels long has a control point 20 pixels from its end, and the arrow is selected
- **THEN** its long segment shows a segment handle and the 20-pixel segment shows none

### Requirement: Reshape a stuck connector by dragging it
Dragging the body of a single selected straight or curved connector with a stuck end SHALL make
a control point where it was grabbed, which follows the pointer, instead of moving the
connector; its ends stay where they stick. On such an elbow the drag SHALL move its middle
segment across, and an elbow with one turn SHALL not change. A connector with no stuck end SHALL
move as a whole.

#### Scenario: A slip on a connected arrow
- **WHEN** an arrow runs between two rectangles, the user selects it and drags it 5 pixels by a slip of the mouse
- **THEN** both ends still stick, and the arrow has a corner 5 pixels off where it was grabbed

#### Scenario: Drag a connected elbow
- **WHEN** an elbow runs from the right side of one rectangle to the left side of a lower rectangle further right, and the user selects it and drags its vertical middle segment 40 pixels to the right
- **THEN** the middle segment is 40 pixels further right and both ends still stick

#### Scenario: Drag an arrow stuck at one end
- **WHEN** an arrow runs from a rectangle to an empty spot, and the user selects it and drags its middle 50 pixels down
- **THEN** its start still sticks to the rectangle, its end stays where it was, and it runs through a new control point
