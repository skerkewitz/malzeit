## MODIFIED Requirements

### Requirement: A click draws no shape
A drag that moves the pointer less than 3 screen pixels SHALL NOT add a shape. With the polygon a click sets a corner instead (see "Draw a polygon").

#### Scenario: Click with the rectangle tool
- **WHEN** the shape tool with the rectangle is active and the user clicks without moving
- **THEN** nothing is added to the board

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the tool is active, its row below the
toolbar SHALL show the shapes with a meaning (see `shape-meanings`), the six plain shapes, the
presets Square and Circle, the eight further shapes (see "More shapes") and after them the polygon, with the chosen
one pressed; picking one SHALL keep the tool active with it. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The inspector
SHALL show the same choices.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in its row
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in its row
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

## ADDED Requirements

### Requirement: Draw a polygon
With the polygon chosen, each click SHALL set a corner. Straight sides SHALL join the corners in their order. A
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
Escape, another tool or another shape SHALL give the drawing up. Enter SHALL do nothing while the corners enclose no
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
