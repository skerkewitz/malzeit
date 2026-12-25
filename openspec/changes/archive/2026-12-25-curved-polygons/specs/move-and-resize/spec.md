# Delta: move-and-resize

## MODIFIED Requirements

### Requirement: Connectors at a polygon
While a corner is moved, added, removed or switched between sharp and smooth, an end of a connector stuck to the polygon SHALL stay at its place on the
board as long as that is inside the outline, and else go to the nearest place on the outline. An end at the
centre SHALL stay at the centre of the box. All SHALL still stick.

#### Scenario: An arrow at a corner that moves away
- **WHEN** an arrow ends on the right side of a polygon and the user drags the corner there 100 pixels to the left
- **THEN** the arrow still sticks and ends on the new outline

#### Scenario: An arrow at a side that curves
- **WHEN** an arrow ends on a straight side of a polygon and a corner beside it is made smooth, so that the outline there runs further in
- **THEN** the arrow still sticks and ends on the new outline

## ADDED Requirements

### Requirement: Smooth and sharp corners
Each corner of a polygon SHALL be sharp or smooth. The outline SHALL run through a smooth corner as a curved connector runs through its
control points, and a side between two sharp corners SHALL be straight. Alt+click on a corner's handle SHALL switch that corner and leave
everything else as it is; two of them in quick succession SHALL switch it back and remove nothing. A press with Alt that becomes a drag
SHALL move the corner and switch nothing.

#### Scenario: Make a corner smooth
- **WHEN** a triangle is selected and the user holds Alt and clicks its top corner
- **THEN** the outline curves through that corner, the lower side is straight, and the corners are where they were

#### Scenario: Make a corner sharp again
- **WHEN** the top corner of a triangle is smooth and the user double-clicks it with Alt held, and then clicks it once with Alt held
- **THEN** it is still smooth after the double-click and sharp after the click, and the triangle has three corners

#### Scenario: Drag a corner with Alt
- **WHEN** a triangle is selected and the user holds Alt and drags a corner
- **THEN** the corner is at the new place and still sharp

#### Scenario: Switch a corner at an angle
- **WHEN** a triangle lies at 90° and the user holds Alt and clicks one of its corners
- **THEN** that corner is smooth, and all corners and the angle are as before

### Requirement: Corners added and removed beside smooth ones
A corner added on a curved side SHALL be smooth, and one added on a straight side sharp. Adding, removing and moving a corner SHALL leave the
others sharp or smooth as they were.

#### Scenario: Add a corner to a curve
- **WHEN** the user drags the handle in the middle of a side that curves
- **THEN** the new corner is smooth, and the others are as they were

#### Scenario: Remove a corner before a smooth one
- **WHEN** the third of four corners is smooth and the user double-clicks the first
- **THEN** of the three corners left the second is smooth

### Requirement: Handles on a curved side
The handle in the middle of a curved side SHALL be on the curve. Where a handle on the outline, the rotate handle, a connect dot or
a handle of the frame are all in reach of the pointer, a press SHALL take the nearest.

#### Scenario: The handle on a curve
- **WHEN** a square whose corners are all smooth is selected
- **THEN** the handle of its right side is on the curve, further out than the corners

#### Scenario: A curve at the rotate handle
- **WHEN** the upper side of a polygon curves out to just beside the rotate handle, and the user drags the rotate handle from its middle
- **THEN** the polygon is rotated and has no new corner

### Requirement: The box of a curved polygon
The box of a polygon SHALL be the one around its corners, also where a curve runs out of it. Its position and size, resizing, snapping and
aligning SHALL go by that box. Clicks SHALL go by the curved outline, and a selection box and a lasso SHALL have to go around all of it.

#### Scenario: Draw a box around a curve
- **WHEN** a curve runs out of the box of a polygon, and the user drags a selection box around its corners alone, and then one around all of it
- **THEN** the first selects nothing, and the second selects the polygon
