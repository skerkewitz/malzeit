## MODIFIED Requirements

### Requirement: Six shapes
The shape tool SHALL draw one of six shapes, each filling the box spanned by the drag: a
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
picked shape SHALL become the shape tool's chosen shape. Picking the rounded box SHALL give them
a radius of 16 on all corners, unless they are rectangles that already have a radius; picking any
other shape SHALL take the radius away.

#### Scenario: Rectangle to diamond
- **WHEN** a rectangle with the text "ok?" and an arrow stuck to it is selected and the user picks the diamond in the quick bar
- **THEN** a diamond in the rectangle's box shows "ok?", and the arrow still sticks to it

#### Scenario: Ellipse to rounded box
- **WHEN** an ellipse filled light blue is selected and the user picks the rounded box in the inspector
- **THEN** it is a rectangle filled light blue with a radius of 16 on all corners, and picking the rectangle makes its corners sharp

## ADDED Requirements

### Requirement: The shape a rectangle shows
In the quick bar and the inspector, a selected rectangle with a radius on any corner SHALL show
as a rounded box, one without as a rectangle.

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
