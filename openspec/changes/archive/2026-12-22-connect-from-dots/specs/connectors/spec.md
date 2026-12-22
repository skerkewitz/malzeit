# Spec Delta

## ADDED Requirements

### Requirement: Connection points
Every object an end can stick to SHALL have four connection points, one per side: where the straight line
from the middle of that side of its box to the middle of the box first meets its outline. Any number of
connector ends SHALL be able to stick to one point.

#### Scenario: The points of a cloud
- **WHEN** a connector ends at the left connection point of a cloud whose outline does not touch its box there
- **THEN** the connector ends on the cloud's outline, with no gap

#### Scenario: Several at one point
- **WHEN** three connectors are drawn to the left connection point of a rectangle
- **THEN** all three stick to it and end at the same place

### Requirement: Ends snap to connection points
An end drawn or moved to within 12 screen pixels of a connection point SHALL go onto it and stick there,
also from outside the object. This SHALL hold for both ends drawn with the connector tool, for an end
moved by its handle and for a connector drawn from a dot (see `connect-from-dots`). With Ctrl (Command on
macOS), or with Shift, which keeps the line's angle, an end SHALL not snap to them.

#### Scenario: Close to the middle of a side
- **WHEN** the user draws an arrow that ends 8 pixels outside the middle of a rectangle's left side
- **THEN** the arrow ends at the middle of the left side and sticks there

#### Scenario: Away from the points
- **WHEN** the user draws an arrow to a place inside a rectangle 40 pixels from each connection point
- **THEN** the arrow sticks to exactly that place

#### Scenario: Ctrl next to a point
- **WHEN** the user draws an arrow with Ctrl held that ends 5 pixels inside the middle of a rectangle's left side
- **THEN** the arrow sticks 5 pixels inside the side

#### Scenario: Move an end to a point
- **WHEN** the user drags the end handle of an arrow to 8 pixels from the top connection point of an ellipse
- **THEN** the arrow sticks to the ellipse at that point

## MODIFIED Requirements

### Requirement: Ends stick where they are drawn
When a line or arrow is drawn, an end that is placed on a shape of any kind, a note, text,
Mermaid diagram or image SHALL stick to it. On means inside it or within 6 screen pixels of its
outline, for shapes with and without a fill. Where such objects overlap, the end SHALL stick to
the one drawn last. The end SHALL stay where the user put it, not jump to another point of the
object, unless it is close to a connection point (see "Ends snap to connection points").

#### Scenario: Arrow between two notes
- **WHEN** the user draws an arrow from inside one note to inside another
- **THEN** the arrow's start sticks to the first note and its end to the second

#### Scenario: End on empty space
- **WHEN** the user draws an arrow from a rectangle to an empty spot
- **THEN** only the arrow's start sticks

#### Scenario: Arrow to a diagram
- **WHEN** the user draws an arrow from a note to inside a Mermaid diagram
- **THEN** the arrow's end sticks to the diagram

#### Scenario: Arrow to a part of a screenshot
- **WHEN** the user draws an arrow from a note to a button in a pasted screenshot and then makes the image twice as large
- **THEN** the arrow's end sticks to the image and still points at the button

#### Scenario: Arrow from a diamond to a cylinder
- **WHEN** the user draws an arrow from the tip of a diamond to the side of a cylinder
- **THEN** the arrow's start sticks to the diamond and its end to the cylinder

### Requirement: Show where an end will stick
While the user drags the end of a line or arrow, the object it would stick to SHALL be
highlighted, and the connection points of an object within 24 screen pixels of the end SHALL show, with
the one the end would snap to filled.

#### Scenario: Over a rectangle
- **WHEN** the user is drawing an arrow and the pointer is over a rectangle
- **THEN** the rectangle is highlighted until the pointer leaves it

#### Scenario: Near a rectangle
- **WHEN** the user is drawing an arrow and its end is 20 pixels from a rectangle's left side
- **THEN** the rectangle shows its four connection points, and none is filled
