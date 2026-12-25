# connect-from-dots Specification

## Purpose

Growing a diagram from the selected shape or note without changing tools: connect dots around it from which a
connected copy is added with a click, and an arrow to another object or to a new one with a drag.

## Requirements

### Requirement: Connect dots around the selected object
While a single shape or note is selected with the Select or Lasso tool, a connect dot SHALL show outside the
middle of each side of its box, 18 screen pixels from it, whatever its outline is. There SHALL be no connect dots
on a locked object, on one under 24 screen pixels wide or high, while the user drags, or while the menu
at an arrow's end is open.

#### Scenario: Select a rectangle for its connect dots
- **WHEN** the user selects a rectangle
- **THEN** four connect dots show around it, one outside the middle of each side

#### Scenario: No connect dots
- **WHEN** the user selects two rectangles, then a locked rectangle, then a text
- **THEN** no connect dots show for any of the three selections

#### Scenario: Too small for connect dots
- **WHEN** a rectangle 100 wide and high is selected and the user zooms out to 10%
- **THEN** it shows no connect dots

### Requirement: Connect dots while writing
While the text of a shape or note is open for writing with the Select or Lasso tool, however it was opened,
that object SHALL show its connect dots. A press on one SHALL end writing, keep what was written, select the object
and work as any press on a connect dot. Enter SHALL stay a line break, and a press elsewhere SHALL work as "What is
selected after writing" in `selection` says.

#### Scenario: On to the next shape while writing
- **WHEN** the user clicks the right connect dot of a rectangle, types "Two" and, without Escape, clicks the right connect dot of the new rectangle and types "Three"
- **THEN** three connected rectangles stand in a row, the second says "Two" and the third "Three"

#### Scenario: Drag while writing
- **WHEN** the user double-clicks a rectangle, types "One" and drags from its lower connect dot onto another rectangle
- **THEN** the rectangle says "One" and is selected, and a connector sticks to both

#### Scenario: Connect dots follow a growing shape
- **WHEN** the user types lines into a rectangle that grows with its text until it is taller
- **THEN** its lower connect dot is still 18 pixels below its box

### Requirement: Preview at a connect dot
While the pointer rests on a connect dot, it SHALL be larger with an arrow in it, and the arrow and the copy
that a click would add SHALL show faintly. Nothing SHALL be added to the board, and others in a room
SHALL not see the preview.

#### Scenario: Rest on a connect dot
- **WHEN** the user moves the pointer onto the right connect dot of a rectangle and then away from it
- **THEN** a faint arrow and rectangle show to its right and go away again, and the board is unchanged

### Requirement: Click a connect dot for a connected copy
A click on a connect dot SHALL add a copy of the object 100 canvas units beside it on that side, and a connector
from the object's connection point there to the facing one of the copy. The copy SHALL have the object's
size and look and no text, and SHALL open for writing. After Escape the copy SHALL be the only
selected object, with its own connect dots.

#### Scenario: Add the next step
- **WHEN** the user clicks the right connect dot of a red rectangle that says "One", types "Two" and presses Escape
- **THEN** a red rectangle of the same size that says "Two" is 100 units to the right, joined by a connector from the first, and it is selected with its connect dots

#### Scenario: A copy of a note
- **WHEN** the user clicks the lower connect dot of a blue note
- **THEN** an empty blue note is below it, connected and open for writing

### Requirement: The copy finds a free place
Where the copy would come closer than 20 canvas units to another object, it SHALL slide along that side,
to one direction and the other in turn, to the nearest place that is free. Connectors, pen strokes,
frames and objects that lie around the whole of the selected one SHALL not be in its way.

#### Scenario: Three branches
- **WHEN** the user clicks the right connect dot of the same rectangle three times, ending the writing each time
- **THEN** three rectangles stand to its right, one level with it, one below and one above, none over another, each with a connector from the same point

#### Scenario: Inside a large shape
- **WHEN** a small rectangle lies inside a large one and the user clicks its right connect dot
- **THEN** the copy is level with the small rectangle, 100 units to its right

### Requirement: Drag an arrow from a connect dot
A drag from a connect dot SHALL draw a connector from the object's connection point on that side to the pointer.
Released on another object, it SHALL stick there as other ends do (see "Ends snap to connection points"
in `connectors`), and the first object SHALL stay selected. Released on the object it came from, it SHALL
add nothing, whatever lies under, around or beside that object; only what lies on the object SHALL take the end there. Others in a room SHALL see it while it is drawn.

#### Scenario: Connect two shapes
- **WHEN** the user drags from the right connect dot of a rectangle to the left side of an ellipse
- **THEN** a connector sticks to both, and the rectangle is still selected

#### Scenario: Change of mind
- **WHEN** the user drags from a connect dot and releases inside the same rectangle
- **THEN** the board is unchanged

#### Scenario: Change of mind on a larger shape
- **WHEN** a small rectangle lies on a large one, and the user drags from a connect dot of the small one and releases inside the small one
- **THEN** the board is unchanged

#### Scenario: To a shape on the shape
- **WHEN** a small rectangle lies on a large one, and the user drags from a connect dot of the large one and releases inside the small one
- **THEN** a connector sticks to both

#### Scenario: Seen in a room
- **WHEN** Anna drags an arrow from a connect dot in a room
- **THEN** Ben sees the arrow before Anna releases the button

### Requirement: Choose what comes at the end
When a connector dragged from a connect dot is released on the empty board, a menu SHALL offer Same again, Text,
Note and the shapes of the shape tool. A pick SHALL add that object at the end, open for writing,
with the connector stuck to its facing connection point. Enter SHALL pick Same again. A new shape SHALL
have the size of the first object, and its look when that is a shape. Square, Circle and Double
circle SHALL be as wide and as high as the first object's shorter side.

#### Scenario: Pick a cloud
- **WHEN** the user drags from the lower connect dot of a rectangle straight down to the empty board and picks Cloud
- **THEN** a cloud of the rectangle's size is there, open for writing, and the connector ends at the top of its outline

#### Scenario: Same again
- **WHEN** the menu is open for an arrow from a green note and the user presses Enter
- **THEN** an empty green note is at the arrow's end, open for writing

#### Scenario: A text at the end
- **WHEN** the user picks Text in the menu, types "later" and presses Escape
- **THEN** the text "later" is at the connector's end, and the connector sticks to it

#### Scenario: Pick a circle
- **WHEN** the user drags from the right connect dot of a rectangle 200 wide and 80 high to the empty board and picks Circle
- **THEN** a circle 80 wide and 80 high is at the connector's end

### Requirement: Leave the end loose
Escape, a press on the board and picking another tool SHALL close the menu and keep the connector with a
loose end. After Escape or the press, the connector SHALL be selected. That press SHALL do nothing else.
When a text picked in the menu is left empty, the text SHALL go away and the connector SHALL stay with
a loose end.

#### Scenario: Escape in the menu
- **WHEN** the menu is open for an arrow from a rectangle and the user presses Escape
- **THEN** the arrow is selected, sticks to the rectangle at its start and to nothing at its end

#### Scenario: Another tool closes the menu
- **WHEN** the menu is open and the user presses `P`
- **THEN** the pen is active, the menu is gone and the arrow is on the board

#### Scenario: A text left empty
- **WHEN** the user picks Text in the menu and presses Escape without typing
- **THEN** there is no text on the board, and the arrow's end sticks to nothing

### Requirement: Looks like the last connector
A connector drawn from a connect dot SHALL have the colour, width, heads, line style, route and text settings of
the connector the user drew last on this page visit, as that one looks now, or as it last looked when it
is gone. Before the first one it SHALL have the style of new connectors. Connectors that were pasted or
came from others in a room SHALL not count as drawn.

#### Scenario: Continue in the same style
- **WHEN** the user draws an arrow, makes it red, dashed and an elbow, and then clicks a connect dot of a black rectangle
- **THEN** the new connector is a red dashed elbow with the same heads, and the copy is black

#### Scenario: The first connector
- **WHEN** no connector was drawn since the page loaded and the user clicks a connect dot
- **THEN** the connector is a straight, solid arrow

### Requirement: A polygon at the end of an arrow
Polygon chosen for the end of an arrow drawn from a connect dot SHALL add a pentagon, or from a polygon one with the same corners.

#### Scenario: Pick the polygon at the end
- **WHEN** the user drags an arrow from a rectangle's connect dot to an empty place and chooses Polygon
- **THEN** a pentagon as large as the rectangle is there, and the arrow sticks to it

### Requirement: Connect dots of a shape at an angle
The connect dots of a shape at an angle SHALL be outside its turned sides. The copy a click adds SHALL have the same angle and lie in the
direction of the dot, and so SHALL Same again at the end of an arrow have the angle. Anything else picked there SHALL be upright.

#### Scenario: A copy of a shape at an angle
- **WHEN** a rectangle lies at 30° and the user clicks the connect dot at its right side
- **THEN** a rectangle at 30° is added further along that direction, with an arrow between the sides that face each other

#### Scenario: Another shape after one at an angle
- **WHEN** the user drags an arrow from a connect dot of a rectangle at 90° to the empty board and picks the ellipse
- **THEN** the ellipse is upright

### Requirement: Dots of an arc
The dots of an arc SHALL be at the sides of its box, and an arrow drawn from one SHALL start at the nearest place of what is
drawn of the arc.

#### Scenario: An arrow from the open side
- **WHEN** the user drags an arrow from the lower dot of an arc that is open at the bottom
- **THEN** the arrow starts at an end of the arc
