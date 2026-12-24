## ADDED Requirements

### Requirement: The nearest connection point wins
Within reach of several connection points or centres, of one object or of more, an end SHALL go onto the nearest,
whichever object it belongs to, a frame among them. Of those at one place, it SHALL go to that of the object the end is on, else
to that of the one drawn last. One that a frame hides SHALL NOT count. Without one within reach the end SHALL stick as described in "Ends stick
where they are drawn".

#### Scenario: A small box in a large one
- **WHEN** a small rectangle lies in a large one and the user draws an arrow that ends 8 pixels left of the small one's left connection point
- **THEN** the arrow ends at that point and sticks to the small rectangle

#### Scenario: Between two boxes
- **WHEN** two rectangles lie 28 pixels apart side by side, and the user draws an arrow that ends between them, 8 pixels from the connection point of the first and 20 from that of the second
- **THEN** the arrow ends at the point of the first and sticks to it

#### Scenario: A point behind a frame
- **WHEN** a frame covers the right side of a rectangle, and the user draws an arrow to a place in the frame 8 pixels from where the rectangle's right connection point is
- **THEN** the arrow ends where it was drawn and does not stick to the rectangle

## MODIFIED Requirements

### Requirement: Ends snap to connection points
An end drawn or moved to within 12 screen pixels of a connection point SHALL go onto it and stick there,
also from outside the object. This SHALL hold for both ends drawn with the connector tool or recognised from the pen, for an end
moved by its handle and for one drawn from a dot (see `connect-from-dots`). With Ctrl (Command on macOS), or
with Shift, which keeps the line's angle, it SHALL not. With Ctrl it SHALL also be drawn at its
place (see "Ends at their place").

#### Scenario: Close to the middle of a side
- **WHEN** the user draws an arrow that ends 8 pixels outside the middle of a rectangle's left side
- **THEN** the arrow ends at the middle of the left side and sticks there

#### Scenario: Away from the points
- **WHEN** the user draws an arrow to a place inside a rectangle 40 pixels from each connection point
- **THEN** the arrow sticks to exactly that place

#### Scenario: Ctrl next to a point
- **WHEN** the user draws an arrow with Ctrl held that ends 5 pixels inside the middle of a rectangle's left side
- **THEN** the arrow sticks 5 pixels inside the side, and its head ends there

#### Scenario: Move an end to a point
- **WHEN** the user drags the end handle of an arrow to 8 pixels from the top connection point of an ellipse
- **THEN** the arrow sticks to the ellipse at that point

### Requirement: Ends stick to a frame's edge
An end placed on a frame's name, where the board draws it, or within 6 screen pixels of its edge, inside or outside, SHALL go onto the
nearest place of the edge and stick there. Elsewhere inside a frame it SHALL NOT stick to it. Another object
within reach SHALL win over the edge. With Shift the end SHALL move along its line to the edge, and SHALL NOT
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

#### Scenario: Arrow above an inner frame
- **WHEN** the user draws an arrow that ends where the title of an inner frame would be
- **THEN** the end does not stick to the inner frame
