## MODIFIED Requirements

### Requirement: Ends stick where they are drawn
When a line or arrow is drawn, an end that is placed on a shape of any kind, a note, text,
Mermaid diagram or image SHALL stick to it. On means inside it or within 6 screen pixels of its
outline, for shapes with and without a fill. Where such objects overlap, the end SHALL stick to
the one drawn last. The end SHALL stay where the user put it, not jump to another point of the
object, unless it snaps (see "Ends snap to connection points" and "Ends snap to the centre").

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
highlighted, and the connection points and the centre of an object within 24 screen pixels of the end
SHALL show, with the one the end would snap to filled.

#### Scenario: Over a rectangle
- **WHEN** the user is drawing an arrow and the pointer is over a rectangle
- **THEN** the rectangle is highlighted until the pointer leaves it

#### Scenario: Near a rectangle
- **WHEN** the user is drawing an arrow and its end is 20 pixels from a rectangle's left side
- **THEN** the rectangle shows its four connection points and its centre, and none is filled

### Requirement: Ends drawn up to the outline
A connector end that sticks to an object SHALL be drawn only up to that object's outline, where the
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

## ADDED Requirements

### Requirement: Ends snap to the centre
The centre of an object's box SHALL attract ends as its connection points do, and of the five the nearest to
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
