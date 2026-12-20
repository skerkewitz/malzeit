# connectors Specification

## Purpose

Lines and arrows as one kind of object, the connector, with heads, line styles and routes, and
keeping a diagram connected while it is rearranged: the ends of connectors stick to the shapes,
notes and texts they were drawn to.

## Requirements

### Requirement: Ends stick where they are drawn
When a line or arrow is drawn, an end that is placed on a shape of any kind, a note, text,
Mermaid diagram or image SHALL stick to it. On means inside it or within 6 screen pixels of its
outline, for shapes with and without a fill. Where such objects overlap, the end SHALL stick to
the one drawn last. The end SHALL stay where the user put it, not jump to another point of the
object.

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
highlighted.

#### Scenario: Over a rectangle
- **WHEN** the user is drawing an arrow and the pointer is over a rectangle
- **THEN** the rectangle is highlighted until the pointer leaves it

### Requirement: Stuck ends follow
When an object is moved or resized, every end stuck to it SHALL move with it and keep its place
relative to the object. When a text's size changes because its text is changed, a Mermaid
diagram's size because its source is changed, or a growing shape's height because its text is
changed, its stuck ends SHALL keep their place relative to its box.

#### Scenario: Move a connected note
- **WHEN** an arrow runs from note A to note B and the user moves note B 200 pixels down
- **THEN** the arrow's start stays at note A and its end moves 200 pixels down with note B

#### Scenario: Resize a connected rectangle
- **WHEN** an arrow ends at the middle of a rectangle's right side and the rectangle is made twice as wide from its left side
- **THEN** the arrow ends at the middle of the new right side

#### Scenario: A diagram grows
- **WHEN** an arrow ends at the middle of a diagram's right side and the diagram becomes wider because a box is added to its source
- **THEN** the arrow ends at the middle of the new right side

#### Scenario: A shape grows with its text
- **WHEN** an arrow ends at the bottom of a growing rectangle and the user types two more lines into it
- **THEN** the arrow ends at the rectangle's new bottom

### Requirement: Unstick
An end SHALL stop sticking when its line or arrow is moved without the object it sticks to,
when that end is dragged by its handle to a place without such an object, and when the object
is removed. An end dragged by its handle onto another object SHALL stick to that object. A
line or arrow moved together with the objects it sticks to SHALL stay stuck.

#### Scenario: Move the arrow alone
- **WHEN** an arrow is stuck to two rectangles and the user selects only the arrow and moves it
- **THEN** the arrow moves and neither of its ends sticks any more

#### Scenario: Delete a connected rectangle
- **WHEN** an arrow is stuck to a rectangle and the user deletes the rectangle
- **THEN** the arrow stays where it was, and its end no longer sticks

#### Scenario: Move everything
- **WHEN** an arrow and both rectangles it sticks to are selected and moved
- **THEN** the arrow still sticks to both

### Requirement: Stuck ends stay stuck in a room
In a room, every end stuck to an object SHALL be shown at its place on that object on every
board, whatever order the changes of the people in the room reach the server in, and after any
undo or redo. An end stuck to an object that a colleague removed SHALL stay where it is, and
SHALL stick to the object again when the removal is undone.

#### Scenario: Move and stick at the same time
- **WHEN** Anna moves a rectangle 300 pixels to the right while Ben sticks the end of an arrow to its left side, and Ben's change reaches the server after Anna's
- **THEN** both see the arrow end at the middle of the rectangle's left side in its new place

#### Scenario: A move undone after a colleague stuck an arrow to it
- **WHEN** Anna moves a rectangle, Ben sticks an arrow to it in its new place, and Anna undoes her move
- **THEN** both see the rectangle back in its old place and the arrow end still at its place on the rectangle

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
