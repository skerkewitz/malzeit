# shape-tools Specification

## Purpose

Clean lines, rectangles, ellipses and arrows: the parts sketches of ideas are made of, which a
mouse cannot draw cleanly by hand.

## Requirements

### Requirement: Draw a shape by dragging
With the line, rectangle, ellipse or arrow tool, dragging with the left mouse button SHALL
draw that shape from where the drag starts to where it ends. Lines and arrows SHALL run from
the start point to the end point; rectangles and ellipses SHALL fill the box spanned by the
two points.

#### Scenario: Rectangle
- **WHEN** the rectangle tool is active and the user drags from one point to another
- **THEN** a rectangle with those two points as opposite corners is on the board

#### Scenario: Ellipse
- **WHEN** the ellipse tool is active and the user drags from one point to another
- **THEN** an ellipse that touches all four sides of the box spanned by the two points is on the board

#### Scenario: Line
- **WHEN** the line tool is active and the user drags from one point to another
- **THEN** a straight line from the first point to the second is on the board

### Requirement: Preview while dragging
While the user drags, the shape SHALL be shown as it would be drawn if the button were
released now.

#### Scenario: Shape follows the pointer
- **WHEN** the user is dragging with the rectangle tool
- **THEN** the rectangle from the start point to the pointer is visible and follows the pointer

### Requirement: Arrow head
An arrow SHALL be a line with an open head at its end point, made of two short lines whose
length grows with the arrow's width.

#### Scenario: Arrow
- **WHEN** the arrow tool is active and the user drags from left to right
- **THEN** a line is drawn with a head at the right end that points to the right

### Requirement: Shift constrains the shape
While Shift is held, a line or arrow SHALL point in the nearest multiple of 45°, and a
rectangle or ellipse SHALL become a square or circle whose side is the larger of the two
dragged distances.

#### Scenario: Almost horizontal line
- **WHEN** the user holds Shift and drags a line 200 pixels to the right and 15 pixels down
- **THEN** the line is exactly horizontal

#### Scenario: Square
- **WHEN** the user holds Shift and drags with the rectangle tool 120 pixels right and 80 pixels down
- **THEN** a square with sides of 120 pixels is drawn towards the bottom right

### Requirement: Outlines only
Shapes SHALL be drawn as outlines in the selected colour and width, with round ends and joins
and no fill.

#### Scenario: Rectangle over a stroke
- **WHEN** the user draws a rectangle around a freehand stroke
- **THEN** the stroke stays visible inside the rectangle

### Requirement: A click draws no shape
A drag that moves the pointer less than 3 screen pixels SHALL NOT add a shape.

#### Scenario: Click with the rectangle tool
- **WHEN** the rectangle tool is active and the user clicks without moving
- **THEN** nothing is added to the board
