## ADDED Requirements

### Requirement: One connector for lines and arrows
Lines and arrows SHALL be one kind of object, the connector: a line from a start to an end, each
end with or without a head. A line SHALL be a connector without heads, an arrow a connector with
an open arrow head at its end. Every rule of the other specs for lines and arrows SHALL hold for
every connector.

#### Scenario: An arrow is a connector
- **WHEN** the user draws an arrow and changes its end head to none
- **THEN** it is drawn as a line, and changing the end head back to an open arrow makes it an arrow again

### Requirement: Connector heads
Each end of a connector SHALL have one of eight heads: none, open arrow, filled triangle, hollow
triangle, filled diamond, hollow diamond, filled circle or bar. A head SHALL point along the
line where it meets the end, grow with the connector's width, and be drawn solid on a dashed or
dotted line. A hollow head SHALL show what is behind it, and the line SHALL end at its back.

#### Scenario: Heads at both ends
- **WHEN** the user gives a connector a filled diamond at its start and a hollow triangle at its end
- **THEN** the connector is drawn with the diamond at its start and an outlined triangle at its end, pointing away from the line

#### Scenario: A dashed arrow
- **WHEN** a thick arrow has the line style dashed
- **THEN** its line is dashed and its head is drawn solid

### Requirement: Connector line styles
A connector SHALL be drawn solid, dashed or dotted, with dashes and dots that scale with its
width, as a shape's outline does (see "Outline styles" in `drawing-style`).

#### Scenario: A dotted line
- **WHEN** the user draws a line with the line style dotted
- **THEN** the line is drawn as a row of dots

### Requirement: Connector routes
A connector SHALL run straight, as an elbow or as a curve. An elbow SHALL be made of horizontal
and vertical segments: from an end stuck to an object it leaves that object's box on the side
nearest the place it sticks to, from a free end along the larger distance to the other end. A
curve SHALL be one smooth arc between the ends whose middle lies off the straight line.

#### Scenario: Elbow between two boxes
- **WHEN** an elbow connector runs from the right side of a rectangle to the left side of a rectangle that is lower and further right
- **THEN** it leaves the first rectangle to the right, turns down, turns right again and reaches the second rectangle from the left, all in horizontal and vertical segments

#### Scenario: A new curve
- **WHEN** the user picks curved for new connectors and draws one 300 pixels long
- **THEN** the connector is drawn as an arc, not a straight line

### Requirement: A bend follows its ends
How far a curve's middle lies off the straight line, and where an elbow's middle segment lies
from the middle between its ends, SHALL be kept as one distance per connector, so that a bent
connector keeps its bend when its ends move, also when they follow the objects they stick to.

#### Scenario: Move a box with a curve to it
- **WHEN** a curved connector runs between two rectangles and the user moves one rectangle 200 pixels down
- **THEN** the connector still runs between both rectangles as a curve bent as far as before

### Requirement: Ends drawn up to the outline
A connector end that sticks to an object SHALL be drawn only up to that object's outline, where
the connector's way to the place it sticks to crosses the outline, with its head there. Where the
end sticks SHALL stay as the user put it. An end outside the object, within reach of its
outline, SHALL be drawn where it is.

#### Scenario: Arrow into a box
- **WHEN** the user draws an arrow from empty space to the middle of a rectangle
- **THEN** the arrow ends at the rectangle's outline, with its head there, and nothing of it is drawn inside the rectangle

#### Scenario: The place it sticks to stays
- **WHEN** an arrow ends inside a rectangle near its top, and the rectangle is made twice as tall
- **THEN** the arrow is aimed at the same place relative to the rectangle and still ends at its outline
