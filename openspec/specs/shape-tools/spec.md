# shape-tools Specification

## Purpose

Clean lines, arrows and shapes (rectangles, ellipses, diamonds, rounded boxes, cylinders and
clouds): the parts sketches of ideas are made of, which a mouse cannot draw cleanly by hand.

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
A drag that moves the pointer less than 3 screen pixels SHALL NOT add a shape.

#### Scenario: Click with the rectangle tool
- **WHEN** the shape tool with the rectangle is active and the user clicks without moving
- **THEN** nothing is added to the board

### Requirement: Six shapes
The shape tool SHALL draw one of six shapes, each filling the box spanned by the drag: a
rectangle; an ellipse touching the box's four sides; a diamond with its corners at the middles of
the box's sides; a rounded box, a rectangle with rounded corners; a cylinder, upright, with an
elliptic top and bottom; and a cloud, a closed outline of bulges.

#### Scenario: Diamond
- **WHEN** the shape tool with the diamond is active and the user drags from (100, 100) to (300, 200)
- **THEN** a diamond with corners at (200, 100), (300, 150), (200, 200) and (100, 150) is on the board

#### Scenario: Cylinder
- **WHEN** the shape tool with the cylinder is active and the user drags a box
- **THEN** an upright cylinder that fills the box is on the board

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the shape tool is active, its row
below the toolbar (see "A row of choices for the active tool" in `tool-selection`) SHALL show the
six shapes with the chosen one pressed; picking one SHALL keep the shape tool active with that
shape. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The
inspector SHALL show the six shapes as well.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in its row
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in its row
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

### Requirement: Change a shape's kind
Picking another shape in the quick bar or the inspector while shapes are selected SHALL turn them
into that shape, keeping their box, colours, outline, text and the line ends stuck to them. The
picked shape SHALL become the shape tool's chosen shape.

#### Scenario: Rectangle to diamond
- **WHEN** a rectangle with the text "ok?" and an arrow stuck to it is selected and the user picks the diamond in the quick bar
- **THEN** a diamond in the rectangle's box shows "ok?", and the arrow still sticks to it

### Requirement: Choose Line or Arrow
The connector tool's button SHALL show Line or Arrow, whichever was chosen last. While the
connector tool is active, its row SHALL show Line, Arrow and the three routes for new
connectors; picking Line or Arrow SHALL make the connector tool active with it. Arrow SHALL be
chosen when the page loads. Choosing Line SHALL set the heads of new connectors to none at both
ends, choosing Arrow to none at the start and an open arrow at the end.

#### Scenario: Pick Line
- **WHEN** the connector tool is active and the user clicks Line in its row
- **THEN** the connector tool is active, its button shows a line, and the next drag draws a connector without heads

#### Scenario: Back to Arrow
- **WHEN** the connector tool is active with Line and the user picks Arrow
- **THEN** the next drag draws a connector with an open arrow at its end

### Requirement: Routes in the connector's row
Picking a route in the connector tool's row SHALL set the route of new connectors, as the same
pick in the inspector does, and the chosen route SHALL look pressed in both.

#### Scenario: An elbow from the row
- **WHEN** the connector tool is active and the user clicks Elbow in its row and draws a connector
- **THEN** the connector is an elbow, and the inspector shows Elbow as the route
