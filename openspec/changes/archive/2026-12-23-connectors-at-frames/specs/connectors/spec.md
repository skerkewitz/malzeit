# connectors Specification Delta

## ADDED Requirements

### Requirement: Ends stick to a frame's edge
An end placed on a frame's name or within 6 screen pixels of its edge, inside or outside, SHALL go onto the
nearest place of the edge and stick there. Elsewhere inside a frame it SHALL NOT stick to it. Another object
within reach SHALL win over the frame. With Shift the end SHALL move along its line to the edge, and SHALL NOT
stick when the line runs beside it; with Ctrl (Command on macOS) the name SHALL NOT catch it.

#### Scenario: Arrow to a frame
- **WHEN** the user draws an arrow from a rectangle outside a frame to 4 pixels inside the frame's left edge, away from the edge's middle
- **THEN** the arrow ends on the left edge and sticks to the frame

#### Scenario: Arrow to a frame's name
- **WHEN** the user draws an arrow to the name of a frame
- **THEN** the arrow ends on the frame's upper edge below the name and sticks to the frame

#### Scenario: Inside a frame
- **WHEN** the user draws an arrow from one empty place in a frame to another, both 60 pixels from its edge
- **THEN** neither end sticks to the frame

#### Scenario: A box at the edge of its frame
- **WHEN** a rectangle in a frame lies 3 pixels from the frame's edge and the user draws an arrow to that side of the rectangle
- **THEN** the arrow sticks to the rectangle and not to the frame

#### Scenario: Shift at a frame
- **WHEN** the user draws an arrow with Shift held at 45 degrees that ends 3 pixels before a frame's edge
- **THEN** the arrow ends on the edge, sticks to the frame and still runs at 45 degrees

#### Scenario: Move a connected frame
- **WHEN** an arrow runs from a rectangle outside a frame to the middle of the frame's right edge, and the user moves the frame and then makes it twice as tall
- **THEN** the arrow starts at the rectangle as before and ends at the middle of the right edge each time

#### Scenario: Delete a connected frame
- **WHEN** an arrow outside a frame is stuck to it and the user deletes the frame
- **THEN** the arrow stays where it was, and its end no longer sticks

### Requirement: Connectors come to a frame from either side
A connector stuck to a frame SHALL be drawn up to the edge on the side it comes from, and one that crosses the
frame SHALL reach the edge it sticks to. The painted tip of a head SHALL touch the edge and not cross it. An
elbow SHALL leave the edge to the inside when its other end is inside the frame, and to the outside otherwise.

#### Scenario: From a box to its own frame
- **WHEN** the user draws an elbow from a rectangle in a frame to the frame's right edge
- **THEN** it reaches the edge from inside, nothing of it is drawn outside the frame, and it moves along when the frame is moved

#### Scenario: Elbow to a frame from outside
- **WHEN** an elbow runs from a rectangle left of a frame and above it to the frame's left edge
- **THEN** it reaches the edge from the left, and nothing of it is drawn inside the frame

#### Scenario: Across a frame
- **WHEN** an arrow runs from a rectangle right of a frame to the frame's left edge
- **THEN** it is drawn across the frame up to the left edge

## MODIFIED Requirements

### Requirement: Connector heads
Each end of a connector SHALL have one of nine heads: none, open arrow, filled triangle, hollow
triangle, filled diamond, hollow diamond, filled circle, bar or cross. A head SHALL point along the
line where it meets the end, grow with the connector's width, and be drawn solid on a dashed or
dotted line. A hollow head SHALL show what is behind it, and the line SHALL end at its back.

#### Scenario: Heads at both ends
- **WHEN** the user gives a connector a filled diamond at its start and a hollow triangle at its end
- **THEN** the connector is drawn with the diamond at its start and an outlined triangle at its end, pointing away from the line

#### Scenario: A dashed arrow
- **WHEN** a thick arrow has the line style dashed
- **THEN** its line is dashed and its head is drawn solid

#### Scenario: A cross
- **WHEN** the user gives an arrow a cross at its end
- **THEN** two short strokes cross there on the line, and nothing of the line is drawn beyond the place where they cross

### Requirement: Ends snap to the centre
The centre of an object's box, except a frame's, SHALL attract ends as its connection points do, and of the five the nearest to
the end SHALL win. An end there SHALL be drawn up to the outline as any other. An elbow SHALL leave the centre
by the side that has the most room between the outline and its other end.

#### Scenario: Arrows at a circle
- **WHEN** the user draws arrows from three places around a circle to within 10 pixels of its middle
- **THEN** all three stick to its centre, point at it and end at the outline in different places

#### Scenario: A small circle
- **WHEN** the user draws an arrow to 3 pixels from the middle of a circle 20 pixels wide
- **THEN** the arrow sticks to the centre and not to a connection point

#### Scenario: An elbow from the centre
- **WHEN** an elbow runs from the centre of a wide rectangle to an object below it and a little to the right
- **THEN** it leaves the rectangle by its lower side
