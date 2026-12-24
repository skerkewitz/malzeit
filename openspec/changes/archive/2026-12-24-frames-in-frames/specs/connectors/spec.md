## MODIFIED Requirements

### Requirement: Ends stick to a frame's edge
An end placed on a frame's name, where the board draws it, or within 6 screen pixels of its edge, inside or outside, SHALL go onto the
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

#### Scenario: Arrow above an inner frame
- **WHEN** the user draws an arrow that ends where the title of an inner frame would be
- **THEN** the end does not stick to the inner frame
