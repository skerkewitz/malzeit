# shape-tools Specification

## Purpose

Clean lines, arrows and shapes (plain ones such as rectangles and clouds, those of flowcharts,
polygons and arcs): the parts sketches of ideas are made of, which a mouse cannot draw cleanly by hand.

## Requirements

### Requirement: Draw a shape by dragging
With the connector or shape tool, dragging with the left mouse button SHALL draw that shape
from where the drag starts to where it ends. Connectors SHALL run from the start point to the
end point, with the heads, line style and route of the connector style (see `connectors`); the
shape tool's shapes SHALL fill the box spanned by the two points.

#### Scenario: Rectangle
- **WHEN** the shape tool with the rectangle is active and the user drags from one point to another
- **THEN** a rectangle with those two points as opposite corners is on the board

#### Scenario: Ellipse
- **WHEN** the shape tool with the ellipse is active and the user drags from one point to another
- **THEN** an ellipse that touches all four sides of the box spanned by the two points is on the board

#### Scenario: Line
- **WHEN** the connector tool with Line is active and the user drags from one point to another
- **THEN** a straight line from the first point to the second is on the board

### Requirement: Preview while dragging
While the user drags, the shape SHALL be shown as it would be drawn if the button were
released now, with its fill and outline style.

#### Scenario: Shape follows the pointer
- **WHEN** the user is dragging with the shape tool and the rectangle
- **THEN** the rectangle from the start point to the pointer is visible and follows the pointer

### Requirement: Arrow head
An arrow SHALL be a connector with an open head at its end point, made of two short lines whose
length grows with the arrow's width.

#### Scenario: Arrow
- **WHEN** the connector tool with Arrow is active and the user drags from left to right
- **THEN** a line is drawn with a head at the right end that points to the right

### Requirement: Shift constrains the shape
While Shift is held, a line or arrow SHALL point in the nearest multiple of 45°, and the shape
tool's box SHALL become a square whose side is the larger of the two dragged distances, so that a
rectangle becomes a square and an ellipse a circle.

#### Scenario: Almost horizontal line
- **WHEN** the user holds Shift and drags a line 200 pixels to the right and 15 pixels down
- **THEN** the line is exactly horizontal

#### Scenario: Square
- **WHEN** the user holds Shift and drags with the shape tool and the rectangle 120 pixels right and 80 pixels down
- **THEN** a square with sides of 120 pixels is drawn towards the bottom right

#### Scenario: Square diamond
- **WHEN** the user holds Shift and drags with the shape tool and the diamond 120 pixels right and 80 pixels down
- **THEN** a diamond in a 120 by 120 box is drawn

### Requirement: A click draws no shape
A drag that moves the pointer less than 3 screen pixels SHALL NOT add a shape, a line or a frame. It SHALL be measured
from where the pointer was pressed, also when the start went from there onto a connection point. A line whose ends both go onto one
connection point SHALL NOT be added either. With the polygon a click sets a corner instead (see "Draw a polygon").

#### Scenario: Click with the rectangle tool
- **WHEN** the shape tool with the rectangle is active and the user clicks without moving
- **THEN** nothing is added to the board

#### Scenario: Click near a connection point
- **WHEN** the arrow tool is active and the user clicks inside a rectangle, 10 pixels from the middle of its right side
- **THEN** nothing is added to the board

### Requirement: Six shapes
Each of the six plain shapes of the shape tool SHALL fill the box spanned by the drag: a
rectangle; an ellipse touching the box's four sides; a diamond with its corners at the middles of
the box's sides; a rounded box, a rectangle whose corners start with a radius of 16 canvas units
whatever its size; a cylinder, upright, with an elliptic top and bottom; and a cloud, a closed
outline of bulges. A rounded box SHALL be a rectangle like any other.

#### Scenario: Diamond
- **WHEN** the shape tool with the diamond is active and the user drags from (100, 100) to (300, 200)
- **THEN** a diamond with corners at (200, 100), (300, 150), (200, 200) and (100, 150) is on the board

#### Scenario: Cylinder
- **WHEN** the shape tool with the cylinder is active and the user drags a box
- **THEN** an upright cylinder that fills the box is on the board

#### Scenario: A rounded box is a rectangle
- **WHEN** the shape tool with the rounded box is active and the user drags a box 300 wide and 60 high
- **THEN** a rectangle with a radius of 16 on all four corners is on the board

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the tool is active, the tool option bar
SHALL show the shapes with a meaning (see `shape-meanings`), the six plain shapes, the
presets Square and Circle, the eight further shapes (see "More shapes") and after them the polygon and the arc, with the chosen
one pressed; picking one SHALL keep the tool active with it. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The inspector
SHALL show the same choices.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in the tool option bar
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in the tool option bar
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

### Requirement: Change a shape's kind
Picking another shape in the quick bar or the inspector while shapes are selected SHALL turn them
into that shape, keeping their box, colours, outline, text and the line ends stuck to them. The
picked shape SHALL become the shape tool's chosen shape. Picking the rounded box SHALL give them
a radius of 16 on all corners, unless they are rectangles that already have a radius; picking any
other plain shape SHALL take the radius away. What picking a shape with a meaning does is in
`shape-meanings`.

#### Scenario: Rectangle to diamond
- **WHEN** a rectangle with the text "ok?" and an arrow stuck to it is selected and the user picks the diamond in the quick bar
- **THEN** a diamond in the rectangle's box shows "ok?", and the arrow still sticks to it

#### Scenario: Ellipse to rounded box
- **WHEN** an ellipse filled light blue is selected and the user picks the rounded box in the inspector
- **THEN** it is a rectangle filled light blue with a radius of 16 on all corners, and picking the rectangle makes its corners sharp

### Requirement: Choose Line or Arrow
The connector tool's button SHALL show Line or Arrow, whichever was chosen last. While the
connector tool is active, the tool option bar SHALL show Line, Arrow and the three routes for new
connectors; picking Line or Arrow SHALL make the connector tool active with it. Arrow SHALL be
chosen when the page loads. Choosing Line SHALL set the heads of new connectors to none at both
ends, choosing Arrow to none at the start and an open arrow at the end.

#### Scenario: Pick Line
- **WHEN** the connector tool is active and the user clicks Line in the tool option bar
- **THEN** the connector tool is active, its button shows a line, and the next drag draws a connector without heads

#### Scenario: Back to Arrow
- **WHEN** the connector tool is active with Line and the user picks Arrow
- **THEN** the next drag draws a connector with an open arrow at its end

### Requirement: Routes in the tool option bar
Picking a route in the tool option bar of the connector tool SHALL set the route of new connectors, as the same
pick in the inspector does, and the chosen route SHALL look pressed in both.

#### Scenario: An elbow from the tool option bar
- **WHEN** the connector tool is active and the user clicks Elbow in the tool option bar and draws a connector
- **THEN** the connector is an elbow, and the inspector shows Elbow as the route

### Requirement: The shape a rectangle shows
In the quick bar and the inspector, a selected rectangle without a meaning SHALL show as a
rounded box when it has a radius on any corner, and as a rectangle otherwise. A shape with a meaning
SHALL show as that meaning.

#### Scenario: A rectangle with a radius shows as a rounded box
- **WHEN** a rectangle is selected and the user gives it a radius of 4 in the inspector
- **THEN** the inspector's shapes show the rounded box as chosen

### Requirement: Corner radius
A rectangle SHALL have a corner radius in canvas units: none (sharp corners), one value for all
four corners, or one value per corner. Each value SHALL be at least 0 and at most 9999. The
outline of the rectangle SHALL be drawn, filled, hit and stuck to with its rounded corners.

#### Scenario: One radius
- **WHEN** a rectangle 200 wide and 100 high is given a radius of 20
- **THEN** all four of its corners are drawn as quarter circles of radius 20

#### Scenario: Each corner
- **WHEN** a rectangle is given the radii 0, 30, 0 and 30, top left first and clockwise
- **THEN** its top right and bottom left corners are round and the other two sharp

### Requirement: The radius when resizing
Resizing a rectangle SHALL NOT change its radius.

#### Scenario: Resize a rounded box
- **WHEN** a rectangle 200 by 100 with a radius of 16 is resized to 400 by 200
- **THEN** its radius is still 16

### Requirement: Too large a radius
Where the radii of two corners on one side are together longer than that side, all four corners
SHALL be drawn smaller by the same factor, until they fit. The values the rectangle holds SHALL
stay as they are.

#### Scenario: A pill
- **WHEN** a rectangle 200 wide and 60 high has a radius of 9999
- **THEN** its left and right ends are drawn as half circles of radius 30

#### Scenario: Room again
- **WHEN** a rectangle 40 by 40 with a radius of 30 is resized to 200 by 200
- **THEN** its corners are drawn with a radius of 30

### Requirement: Square and Circle
Square SHALL draw a rectangle, Circle an ellipse and Double circle a double circle, each in a box whose sides are the larger of
the two dragged distances, without Shift, and each with Keep proportions on (see
`move-and-resize`). Every other entry of the chooser SHALL draw a shape with Keep proportions off.

#### Scenario: Draw a circle
- **WHEN** the shape tool with Circle is active and the user drags 120 pixels right and 80 pixels down
- **THEN** an ellipse 120 by 120 that keeps its proportions is on the board, and a resize to the right alone keeps it a circle

#### Scenario: Draw a square
- **WHEN** the shape tool with Square is active and the user drags 80 pixels right and 120 pixels down
- **THEN** a rectangle 120 by 120 with sharp corners that keeps its proportions is on the board

### Requirement: Square or Circle for a selected shape
Picking Square, Circle or Double circle in the quick bar or the inspector while shapes are selected SHALL turn
them into a rectangle, an ellipse or a double circle whose sides are as long as their shorter side, about their
centre, with Keep proportions on (see `move-and-resize`). Picking the rectangle, the rounded box
or the ellipse SHALL switch Keep proportions off; every other shape without a meaning
SHALL leave it as it is.

#### Scenario: Rectangle to square
- **WHEN** a rectangle 200 wide and 100 high with its top left corner at (0, 0) and the text "ok?" is selected and the user picks Square in the inspector
- **THEN** it is a rectangle 100 by 100 with its top left corner at (50, 0) that shows "ok?" and keeps its proportions, and picking the rectangle switches Keep proportions off and leaves it 100 by 100

### Requirement: The shape a square or circle shows
In the quick bar and the inspector, a selected rectangle without a radius or a meaning and a
selected ellipse SHALL show as Square or Circle when they keep their proportions and their sides are equal, and as
the rectangle or the ellipse otherwise.

#### Scenario: A circle shows as a circle
- **WHEN** an ellipse 100 by 100 that keeps its proportions is selected
- **THEN** the inspector's shapes show Circle as chosen, and after Keep proportions is switched off they show the ellipse

### Requirement: More shapes
The shape tool SHALL draw eight further shapes of a flowchart, each filling its box: a hexagon with a tip on
the left and the right; a parallelogram leaning right and one leaning left; a trapezoid with the wide edge
below and one with it above; a double-sided box, a rectangle with a line inside each side; a double circle,
one circle in another; and a flag with a notch on the left.

#### Scenario: Draw each further shape
- **WHEN** the user picks each of the eight in turn and drags a box
- **THEN** each box is filled by that shape in the chosen colour, and the inspector shows it as chosen when it is selected

#### Scenario: An arrow to a sloped side
- **WHEN** the user draws an arrow to the right side of a parallelogram leaning right
- **THEN** the arrow sticks to it and ends on the sloped side, not at the box around it

#### Scenario: A double circle has equal sides
- **WHEN** the user picks Double circle and drags 120 pixels right and 80 pixels down
- **THEN** a double circle 120 by 120 that keeps its proportions is on the board

### Requirement: What the further shapes usually mean
The tooltip of a further shape SHALL say what it usually stands for in a flowchart, if there is such a use. The
shape SHALL NOT hold this as a meaning (see `shape-meanings`), and a legend SHALL NOT list it.

#### Scenario: The tooltip of the hexagon
- **WHEN** the user points at the hexagon in the tool option bar of the shape tool
- **THEN** the tooltip says that it is often a preparation

### Requirement: Draw a polygon
With the polygon chosen, each click SHALL set a corner, a sharp one, or with Alt held a smooth one (see "Smooth and sharp
corners" in `move-and-resize`). Sides SHALL join the corners in their order, straight ones between two sharp corners. A
click on the first corner, a double-click or Enter SHALL close the polygon and add it as one shape in the chosen style,
in the box around its corners.

#### Scenario: Set the corners by clicks
- **WHEN** the user picks the polygon, clicks (300, 500), (400, 300) and (500, 500), and then the first corner
- **THEN** a triangle with these corners is on the board and selected, and Select is active

#### Scenario: Close with Enter
- **WHEN** the user sets four corners and presses Enter
- **THEN** a polygon with these four corners is on the board

#### Scenario: Close with a double-click
- **WHEN** the user sets two corners and double-clicks at a third place
- **THEN** a triangle with its third corner there is on the board, and no text is open

#### Scenario: Set a smooth corner
- **WHEN** the user sets a corner, holds Alt for the click that sets the second, releases it, sets a third and presses Enter
- **THEN** the outline curves through the second corner, and the side between the other two is straight

### Requirement: Where the corners of a polygon go
A corner SHALL snap as the corner of a drawn box does, unless Ctrl is held; with Shift its side SHALL point in the
nearest multiple of 45°. Until the polygon is closed, the board SHALL show what a click at the pointer would leave, with
a mark on each corner. A polygon has at most 100 corners; more clicks SHALL set none.

#### Scenario: The outline while drawing
- **WHEN** the user has set two corners and moves the pointer aside without a button pressed
- **THEN** the triangle of both corners and the pointer shows, and the board has no object yet

#### Scenario: A side at 45°
- **WHEN** the user sets a corner, holds Shift and clicks 200 pixels to the right and 12 pixels down
- **THEN** the side is exactly horizontal

### Requirement: Take back a corner or the whole drawing
While a polygon is being drawn, Backspace and Ctrl+Z SHALL take back the corner set last and change nothing else.
Escape, another tool or another shape SHALL give the drawing up; Escape with the button held SHALL give up only the
corner of that press (see `giving-up`). Enter SHALL do nothing while the corners enclose no
area.

#### Scenario: Take back the last corner
- **WHEN** a rectangle is on the board, and the user sets four corners, presses Backspace, then Ctrl+Z, sets another and presses Enter
- **THEN** the polygon has the first two corners and the one set afterwards, and the rectangle is still there

#### Scenario: Give a polygon up
- **WHEN** the user sets three corners and presses Escape
- **THEN** the board is empty, and the next click starts another polygon

#### Scenario: Too few corners
- **WHEN** the user sets two corners and presses Enter
- **THEN** nothing is added, and a third corner and Enter add a triangle

#### Scenario: Give up one corner
- **WHEN** the user has set two corners, presses the button for a third, presses Escape and lets go
- **THEN** the polygon has its two corners, and goes on with the next click

### Requirement: Turn a shape into a polygon
Picking the polygon for a selected shape SHALL turn it into one whose corners are where the straight sides of its
outline met, those of a rectangle without its rounding. A shape with curves SHALL become a pentagon that fills its
box. Picking another shape for a polygon SHALL drop its corners.

#### Scenario: A diamond becomes a polygon
- **WHEN** a diamond is selected and the user picks Polygon in the inspector
- **THEN** it looks as before, and has a handle on each of its four corners

#### Scenario: An ellipse becomes a polygon
- **WHEN** an ellipse is selected, and the user picks Polygon and then Rectangle
- **THEN** it is a pentagon in the same box, then a rectangle in that box

### Requirement: Choosing Line or Arrow again
Choosing Line or Arrow SHALL set the heads of new connectors each time, also when it was chosen before or the
connector tool is active with it already. Its key, its place in the tool option bar and the tool's button SHALL all count as
choosing. Heads picked after that SHALL hold until Line or Arrow is chosen again.

#### Scenario: Choosing Arrow again
- **WHEN** the connector tool is active with Arrow, the user picks no head for the end, draws a connector, presses `A` and draws another
- **THEN** the first connector has no head, and the second an open arrow at its end

### Requirement: Draw an arc
With the arc chosen, a drag SHALL draw a part of the ellipse that fills the dragged box, from 225° to 135° through the
top. Angles SHALL count from the top, clockwise, in degrees. The arc SHALL run clockwise from its start to its end, and all the
way round where both are the same. Without a fill it SHALL be an open line. Its box SHALL be that of the whole ellipse,
whatever its angles are.

#### Scenario: The range of a knob
- **WHEN** the user picks the arc and drags a box of 200 by 200
- **THEN** a line runs around it from the lower left over the top to the lower right, open at the bottom, and its box is 200 by 200

#### Scenario: A full ring
- **WHEN** an arc is selected and the user sets its end to the angle of its start
- **THEN** the line goes all the way round

### Requirement: Fill an arc
With a fill an arc SHALL be a pie piece, whose outline also runs along both straight sides to the middle. With a hole it SHALL
be a ring segment, whose outline goes around it along the hole too. The hole SHALL be a share of the radius from 0 to below 1, and SHALL count only with a fill.

#### Scenario: A pie piece
- **WHEN** an arc from 0° to 90° is selected and the user picks a fill
- **THEN** the upper right quarter is filled up to the middle, with an outline all the way round

#### Scenario: A ring segment
- **WHEN** the user then sets its hole to 50
- **THEN** the half near the middle is empty, and the outline runs around the rest

### Requirement: Turn a shape into an arc
Picking the arc for a selected shape SHALL turn it into one with the angles of a new arc, in the same box. Picking another shape for an arc
SHALL drop its angles, its hole and its flat ends.

#### Scenario: An ellipse becomes an arc
- **WHEN** an ellipse is selected, and the user picks Arc, sets another end and picks Ellipse and Arc again
- **THEN** it is an arc from 225° to 135° in the box of the ellipse
