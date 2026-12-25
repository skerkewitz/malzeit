# Spec Delta

## MODIFIED Requirements

### Requirement: Ends snap to connection points
An end drawn or moved to within 12 screen pixels of a connection point SHALL go onto it and stick there,
also from outside the object. This SHALL hold for both ends drawn with the connector tool or recognised from the pen, for an end
moved by its handle and for one drawn from a connect dot (see `connect-from-dots`). With Ctrl (Command on macOS), or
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

### Requirement: Where ends can be at their place
A start and an end drawn with the connector tool, an end moved by its handle and the end of a connector drawn from a connect dot
SHALL be able to be at their place, on every route and with Shift as well. The start SHALL go by whether Ctrl was
held at the press, an end by whether it is held at the release. Both exports SHALL show it.

#### Scenario: Move an end with Ctrl
- **WHEN** an arrow stops at the outline of a rectangle, and the user drags its end handle to a place inside with Ctrl held, and later to another place inside without it
- **THEN** the arrow is drawn to the first place after the first drag, and up to the outline after the second

#### Scenario: Start inside an object
- **WHEN** the user presses with Ctrl held inside a rectangle, releases Ctrl and draws a line to the empty board
- **THEN** the line begins at the place that was pressed

#### Scenario: From a connect dot to a place inside
- **WHEN** the user drags from a connect dot of a rectangle to a place inside an ellipse with Ctrl held
- **THEN** the connector's head is at that place in the ellipse

#### Scenario: Exported at its place
- **WHEN** the user exports an arrow that ends at its place inside a rectangle as an SVG and as a PNG
- **THEN** both show the arrow drawn to that place
