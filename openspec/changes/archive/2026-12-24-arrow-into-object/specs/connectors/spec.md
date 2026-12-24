## ADDED Requirements

### Requirement: Ends at their place
An end that is dropped with Ctrl (Command on macOS) held where it sticks to an object SHALL go to exactly that
place, and the line and its head SHALL end there and not at the outline. The end SHALL keep sticking at its share of
the object's box. Without Ctrl an end SHALL stop at the outline, also one that was at its place before it was
moved. At a frame Ctrl SHALL make no difference to this, as ends lie on its edge.

#### Scenario: Point at a button in a screenshot
- **WHEN** the user draws an arrow from the empty board to a place inside an image with Ctrl held
- **THEN** the arrow sticks to the image, and its line and head are drawn to that place

#### Scenario: The picture is moved and scaled
- **WHEN** an arrow ends at its place inside an image, and the user moves the image and makes it larger
- **THEN** the arrow's head is still at the same part of the picture

#### Scenario: Without the key
- **WHEN** the user draws an arrow to a place inside an image without Ctrl
- **THEN** the arrow sticks to that place and is drawn up to the image's outline

#### Scenario: Ctrl at a frame
- **WHEN** the user draws an arrow with Ctrl held that ends 4 pixels inside a frame's edge
- **THEN** the arrow ends on the edge, as without Ctrl

### Requirement: Where ends can be at their place
A start and an end drawn with the connector tool, an end moved by its handle and the end of a connector drawn from a dot
SHALL be able to be at their place, on every route and with Shift as well. The start SHALL go by whether Ctrl was
held at the press, an end by whether it is held at the release. Both exports SHALL show it.

#### Scenario: Move an end with Ctrl
- **WHEN** an arrow stops at the outline of a rectangle, and the user drags its end handle to a place inside with Ctrl held, and later to another place inside without it
- **THEN** the arrow is drawn to the first place after the first drag, and up to the outline after the second

#### Scenario: Start inside an object
- **WHEN** the user presses with Ctrl held inside a rectangle, releases Ctrl and draws a line to the empty board
- **THEN** the line begins at the place that was pressed

#### Scenario: From a dot to a place inside
- **WHEN** the user drags from a dot of a rectangle to a place inside an ellipse with Ctrl held
- **THEN** the connector's head is at that place in the ellipse

#### Scenario: Exported at its place
- **WHEN** the user exports an arrow that ends at its place inside a rectangle as an SVG and as a PNG
- **THEN** both show the arrow drawn to that place

### Requirement: Show where an end will stop
While the user drags the end of a line or arrow, the line SHALL be drawn as it will be after the release, up to the
outline or to its place in the object. A small dot SHALL mark the place in the object of an end that stops at
the outline, and a ring an end that will be at its place. Pressing or releasing Ctrl (Command on macOS) SHALL change this
at once, also without a move of the pointer.

#### Scenario: Ctrl while an end is dragged
- **WHEN** the user has dragged the end of a new arrow to a place inside a rectangle, holds still, and presses and releases Ctrl
- **THEN** the arrow reaches the place, with a ring around its end, while Ctrl is down, and stops at the rectangle's outline before and after

### Requirement: An elbow to a place inside
An elbow with an end at its place SHALL run to it from the side of the object it would leave by if it stopped at the outline.
When its other end is within the object's box as well, it SHALL go straight towards that end and need not leave the object.

#### Scenario: An elbow into a picture
- **WHEN** an elbow runs from a rectangle left of an image to a place inside near the image's left side, drawn at its place
- **THEN** it comes in through the left side, and its last segment is horizontal and ends at the place

#### Scenario: An elbow within a picture
- **WHEN** an elbow runs from a text that lies on an image to a place in the image, drawn at its place
- **THEN** all of it is inside the image

## MODIFIED Requirements

### Requirement: Ends snap to connection points
An end drawn or moved to within 12 screen pixels of a connection point SHALL go onto it and stick there,
also from outside the object. This SHALL hold for both ends drawn with the connector tool, for an end
moved by its handle and for a connector drawn from a dot (see `connect-from-dots`). With Ctrl (Command on
macOS), or with Shift, which keeps the line's angle, an end SHALL not snap to them. With Ctrl it SHALL also be
drawn at its place (see "Ends at their place").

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

### Requirement: Ends drawn up to the outline
Unless it is "at its place", a stuck end SHALL be drawn only up to the object's outline, where the
connector's way to the place it sticks to crosses it, and that place SHALL stay as the user put it. The
painted tip of a head SHALL end at the outline's outer edge, whatever the widths, also at a connection
point. An end outside the object, within reach of its outline, SHALL be drawn where it is, unless its
head would reach into the outline.

#### Scenario: Arrow into a box
- **WHEN** the user draws an arrow from empty space to the middle of a rectangle
- **THEN** the arrow ends at the rectangle's outline, with its head there, and nothing of it is drawn inside the rectangle

#### Scenario: The place it sticks to stays
- **WHEN** an arrow ends inside a rectangle near its top, and the rectangle is made twice as tall
- **THEN** the arrow is aimed at the same place relative to the rectangle and still ends at its outline

#### Scenario: A wide arrow at an outline
- **WHEN** an arrow 24 wide ends at the left connection point of a rectangle with an outline 4 wide
- **THEN** the head's painted tip touches the outline from outside and covers nothing of it

#### Scenario: At a slant
- **WHEN** an arrow meets the side of a rectangle at an angle of 30 degrees
- **THEN** its head's painted tip touches the outline and does not reach into it
