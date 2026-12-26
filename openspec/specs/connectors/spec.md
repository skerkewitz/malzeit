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
An end SHALL stop sticking when it is dragged by its handle off any object, when its connector
is moved or resized with other objects but without the one it sticks to, and when that object is removed.
An end dragged onto another object SHALL stick to it. A connector moved or resized with the objects it
sticks to SHALL stay stuck, and so SHALL one dragged on its own (see "Reshape a stuck connector
by dragging it" in `move-and-resize`).

#### Scenario: Move the arrow alone
- **WHEN** an arrow is stuck to two rectangles and the user selects only the arrow and drags its middle 60 pixels up
- **THEN** both ends still stick to their rectangles, and the arrow runs through a new control point 60 pixels above where it was grabbed

#### Scenario: Drag a free arrow
- **WHEN** an arrow with no stuck end is selected and the user drags it 100 pixels to the right
- **THEN** the whole arrow is 100 pixels further right

#### Scenario: Move the arrow with another object
- **WHEN** an arrow is stuck to two rectangles, and the user selects the arrow and a note and moves them
- **THEN** the arrow moves with the note and neither of its ends sticks any more

#### Scenario: Delete a connected rectangle
- **WHEN** an arrow is stuck to a rectangle and the user deletes the rectangle
- **THEN** the arrow stays where it was, and its end no longer sticks

#### Scenario: Move everything
- **WHEN** an arrow and both rectangles it sticks to are selected and moved
- **THEN** the arrow still sticks to both

#### Scenario: Resize the arrow with another object
- **WHEN** an arrow is stuck to two rectangles, and the user selects the arrow and a note and resizes them
- **THEN** the arrow is resized with the note and neither of its ends sticks any more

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

### Requirement: Connector line styles
A connector SHALL be drawn solid, dashed or dotted, with dashes and dots that scale with its
width, as a shape's outline does (see "Outline styles" in `drawing-style`).

#### Scenario: A dotted line
- **WHEN** the user draws a line with the line style dotted
- **THEN** the line is drawn as a row of dots

### Requirement: Connector routes
A connector SHALL run straight, as an elbow or as a curve. A straight connector SHALL run from
its start through each control point to its end with sharp corners at the points, a curve as
one smooth line through them all, straight when it has none. An elbow SHALL be made of
horizontal and vertical segments. From a stuck end it leaves the object's box outwards, on the side
nearest that end, from a free one along the larger distance to the other end, and it goes round
the boxes it connects.

#### Scenario: Elbow between two boxes
- **WHEN** an elbow connector runs from the right side of a rectangle to the left side of a rectangle that is lower and further right
- **THEN** it leaves the first rectangle to the right, turns down, turns right again and reaches the second rectangle from the left, all in horizontal and vertical segments

#### Scenario: A new curve
- **WHEN** the user picks curved for new connectors and draws one 300 pixels long
- **THEN** the connector is drawn as an arc, not a straight line

#### Scenario: Around a box
- **WHEN** a straight arrow runs through two control points, one above its start and one above its end
- **THEN** it is drawn as three straight segments, up, across and down, with sharp corners at the points

### Requirement: Control points follow their ends
Each control point SHALL keep its place relative to the connector's ends, so that a connector
keeps its shape when its ends move, also when they follow the objects they stick to: when one
end moves, a point moves by a share of that end's movement, the larger the nearer the point lies
to that end along the connector.

#### Scenario: Move a box with a curve to it
- **WHEN** a curved connector runs between two rectangles and the user moves one rectangle 200 pixels down
- **THEN** the connector still runs between both rectangles as a curve

#### Scenario: Only the near part bends
- **WHEN** a straight connector runs from rectangle A to rectangle B through three control points spread evenly along it, and the user moves rectangle B 200 pixels down
- **THEN** the point nearest A moves 50 pixels down, the middle point 100 pixels and the point nearest B 150 pixels, and the end stuck to A stays where it was

#### Scenario: Move the whole connector
- **WHEN** a free connector with two control points is moved 100 pixels to the right
- **THEN** both control points are 100 pixels further right as well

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

### Requirement: Control points and the route
Changing a connector between straight and curve SHALL keep its control points. An elbow SHALL
have no control points: a connector changed to an elbow SHALL drop them, and one changed from an
elbow SHALL drop the places of its segments. A connector changed to
a curve without control points SHALL get one, off the middle of the straight line by a fifth of
its length.

#### Scenario: Sharp to smooth
- **WHEN** a straight connector with two control points is changed to curved
- **THEN** it is drawn as a smooth line through the same two points, and changing it back to straight draws the sharp corners again

#### Scenario: To an elbow and back
- **WHEN** a straight connector with two control points is changed to an elbow and then back to straight
- **THEN** it runs straight from end to end without control points

### Requirement: An elbow keeps its segments
The segments of an elbow the user moved SHALL keep their places relative to its ends, each
following an end more the nearer it is to it, and SHALL stay horizontal and vertical when the ends
move. An end stuck to another side of its object SHALL leave by that side. An elbow with more
than three segments SHALL keep them clear of the objects its ends stick to, where it leaves them.

#### Scenario: Move a box with a detour to it
- **WHEN** an elbow runs in five segments round a box between two rectangles, and the user moves the second rectangle 100 pixels down and 60 to the right
- **THEN** the elbow still has five segments, all horizontal or vertical, and its end sticks to the second rectangle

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

### Requirement: Show where a start will stick
With Line or Arrow active, the object that the start would stick to SHALL be highlighted while the pointer
rests there, with the connection points and the centre of an object within 24 screen pixels, as at an end. While
the line is drawn, the object its start sticks to SHALL stay highlighted.

#### Scenario: Before the arrow is drawn
- **WHEN** the arrow tool is active and the user moves the pointer onto a rectangle and away again
- **THEN** the rectangle is highlighted with its connection points while the pointer is on it, and not afterwards

#### Scenario: While the arrow is drawn
- **WHEN** the user draws an arrow from a rectangle to the empty board and has not released yet
- **THEN** the rectangle is highlighted, and after the release it is not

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

### Requirement: An elbow goes round its objects
The plain way of an elbow has one turn, or one middle segment halfway between where it leaves its ends. Where that runs, from
outline to outline, through an object an end sticks to, the elbow SHALL run round both boxes instead, with as few turns as
possible and, among those, the shorter way. The way SHALL follow from the board's content alone, so that everyone in a room sees the same. It SHALL NOT
go round other objects. Its segments SHALL be moved as those of any elbow.

#### Scenario: The second box below the first
- **WHEN** an elbow runs from the right side of a rectangle to the left side of another, and the user moves the second rectangle to 50 pixels below the first
- **THEN** the elbow leaves the first to the right, runs down, back between the two and down again, and reaches the second from the left, and crosses neither

#### Scenario: Move a segment of the way round
- **WHEN** an elbow goes round its two rectangles in five segments, and the user drags the one that runs between them 8 pixels down
- **THEN** that segment is 8 pixels lower, the other segments stay in line with it, and both ends still stick

#### Scenario: The way round in an export
- **WHEN** the user exports an elbow that goes round its two rectangles as an SVG and as a PNG
- **THEN** both show it on the way the board shows

### Requirement: Room beside the boxes
An elbow that goes round its objects SHALL keep 24 canvas units from each box, more only where a wide head needs it. Where the
boxes are closer than 48, it SHALL keep an equal share of the room between them, at least 12.

#### Scenario: Close boxes
- **WHEN** two rectangles lie 30 pixels apart side by side, and an elbow runs from the lower side of the left one to the upper side of the right one
- **THEN** it runs up between the two, 15 pixels from each

### Requirement: Where an elbow keeps its plain way
An elbow SHALL keep its plain way exactly where that runs through neither object, and also where there is no room to go round:
the boxes overlap, an end lies in the other box, or the boxes are less than 24 canvas units apart and the way needs the room between them.
An elbow whose segments the user moved SHALL keep the shape it was given, also through a box. A frame, and an object
the elbow stays inside, SHALL NOT count as in the way.

#### Scenario: Boxes that overlap
- **WHEN** an elbow runs round two rectangles, and the user moves one so that it covers part of the other
- **THEN** the elbow has at most three segments again

#### Scenario: A shaped elbow stays
- **WHEN** the user has moved the middle segment of an elbow between two rectangles, and moves the second rectangle below the first
- **THEN** the elbow still has one middle segment, as far off the middle as before

### Requirement: The side an elbow leaves by
The side of its object's box nearest a stuck end SHALL be the one at the smallest distance on the board, also for an
elbow the user shaped. Of two as near, left and right SHALL win over top and bottom, and left over right. An end
halfway between two opposite sides, as every connection point is, SHALL leave by the nearer of the other two.

#### Scenario: Near the top of a wide box
- **WHEN** an elbow starts 20 below the top and 70 from the left side of a rectangle 500 wide and 80 high, and ends higher up and further right
- **THEN** it leaves the rectangle by its top

#### Scenario: The left point of a wide triangle
- **WHEN** an elbow starts at the left connection point of a triangle 400 wide and 80 high, which is nearer to the top of its box than to the left side, and ends lower and further left
- **THEN** it leaves the triangle to the left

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

### Requirement: Ends at shapes without an outline
Ends SHALL stick to a shape without an outline as to any other: inside its form or within 6 screen pixels of its edge, with
a fill or without, and with the same connection points and centre. They SHALL be drawn up to the edge of the form, with no
gap for a line that is not there, and SHALL move up to it, or back, when the outline goes or comes back.

#### Scenario: An arrow to a filled area
- **WHEN** an arrow ends at a filled rectangle with an outline 12 wide, and the user picks None for the rectangle
- **THEN** the tip of the arrow's head touches the edge of the fill

#### Scenario: An arrow to a shape that is only a text
- **WHEN** the user draws an arrow to a place inside a rectangle without fill and outline, away from its text
- **THEN** the arrow sticks to the rectangle and ends at the edge of its form

### Requirement: Ends at something rotated
When an object is rotated, every end stuck to it SHALL keep its place on it. Its connection points SHALL turn with it. The side an elbow leaves
by SHALL be found on the object before it turns, and the elbow SHALL leave in the direction left, right, up or down that this side points to
most; halfway between two, left or right.

#### Scenario: Rotate a connected image
- **WHEN** an arrow ends at the middle of an image's right side and the user rotates the image by 90° to the right
- **THEN** the arrow ends at the middle of its lower side on the board, which was the right one

#### Scenario: An elbow from a rotated image
- **WHEN** an elbow starts at the right connection point of an image and the image is turned by 60°
- **THEN** it leaves the image downwards

#### Scenario: An arrow at a turned shape
- **WHEN** an arrow ends at a rectangle and the user turns that by 45°
- **THEN** the arrow is drawn up to the turned outline

#### Scenario: An arrow at an arc at an angle
- **WHEN** an arrow sticks to the top of an arc that is open at the bottom, and the user turns the arc by 90°
- **THEN** the arrow ends at the right of it, on the line of the arc

### Requirement: Ends at an arc
An end SHALL stick to an arc on or near what is drawn of it. It SHALL be drawn on that also when the arc gets other angles: at
the nearest place that is there, and back at its own when that is. An end at its exact place SHALL stay there. The centre SHALL
be offered only on an arc with a fill and without a hole.

#### Scenario: An arrow to a gauge
- **WHEN** an arrow ends at the right end of an arc, and the user turns that end to the top
- **THEN** the arrow still sticks and ends at the top, and when the arc is turned back it ends at the right again

### Requirement: Flat ends at an outline
A flat end that sticks to an outline that is slanted or round SHALL leave no gap between the line and the outline.

#### Scenario: A wide flat line at a diamond
- **WHEN** a line 16 wide with flat ends sticks to the slanted side of a diamond
- **THEN** both corners of its end touch the side

### Requirement: Stuck ends while scaling
An end that sticks to an object SHALL stay stuck when its connector is scaled without that object.

#### Scenario: Scale an arrow with one of its objects
- **WHEN** an arrow sticks to two rectangles, and the user selects the arrow and one of them and scales them to 200%
- **THEN** the arrow still sticks to both, the other rectangle is where it was, and the arrow's line is twice as wide

### Requirement: Ends at the outline of a frame
An end that sticks to a frame SHALL stop at the outer side of the frame's outline, with or without a head, and one that comes from
inside the frame at the inner side. At the thin edge it SHALL end on the edge.

#### Scenario: An arrow to a thick outline
- **WHEN** an arrow from a rectangle sticks to the left side of a frame and the user makes the frame's outline 24 wide
- **THEN** the painted tip of the arrow is 12 units left of the frame's side
