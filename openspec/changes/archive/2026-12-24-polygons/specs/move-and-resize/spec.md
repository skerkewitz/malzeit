## ADDED Requirements

### Requirement: Shape a polygon by its corners
When a single polygon is selected, dragging the handle on a corner SHALL move that corner, snapped as the corner of a
drawn box unless Ctrl is held. Dragging the handle in the middle of a side SHALL make a new corner there that follows the
pointer. A double-click on a corner SHALL remove it, unless only three are left, and SHALL never open the text. The other
corners SHALL stay where they are, and the box SHALL fit the corners again.

#### Scenario: Move a corner out of the box
- **WHEN** a triangle with the corners (300, 500), (400, 300) and (500, 500) is selected and the user drags the corner on the right to (600, 560)
- **THEN** its box is 300 wide and 260 high, and its other corners are where they were

#### Scenario: Add a corner
- **WHEN** a triangle is selected and the user drags the handle in the middle of its lower side 80 pixels down
- **THEN** it has four corners, the new one 80 pixels below that side

#### Scenario: Remove a corner
- **WHEN** a polygon with four corners is selected and the user double-clicks one of them
- **THEN** it has the other three, and no text is open

#### Scenario: Three corners stay
- **WHEN** a triangle is selected and the user double-clicks a corner
- **THEN** it is unchanged, and no text is open

#### Scenario: Resize a polygon
- **WHEN** a triangle is selected and the user drags the lower right handle of its frame so that it is twice as wide
- **THEN** its corners are twice as far apart from left to right and as high as before

### Requirement: Where a polygon's handles sit
A side shorter than 32 screen pixels, and any side of a polygon with 100 corners, SHALL have no handle in its middle. The
frame of a polygon SHALL be further out than that of other objects, so that its handles are clear of the corners'.

#### Scenario: Handles on a short side
- **WHEN** a polygon with sides of 200, 200 and 20 pixels is selected
- **THEN** the long sides have a handle in their middle and the short one has none

### Requirement: Connectors at a polygon
While a corner is moved, added or removed, an end of a connector stuck to the polygon SHALL stay at its place on the
board as long as that is inside the outline, and else go to the nearest place on the outline. An end at the
centre SHALL stay at the centre of the box. All SHALL still stick.

#### Scenario: An arrow at a corner that moves away
- **WHEN** an arrow ends on the right side of a polygon and the user drags the corner there 100 pixels to the left
- **THEN** the arrow still sticks and ends on the new outline
