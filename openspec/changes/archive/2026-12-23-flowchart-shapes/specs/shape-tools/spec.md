# shape-tools Delta

## ADDED Requirements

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
- **WHEN** the user points at the hexagon in the shape tool's row
- **THEN** the tooltip says that it is often a preparation

## MODIFIED Requirements

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the tool is active, its row below the
toolbar SHALL show the shapes with a meaning (see `shape-meanings`), the six plain shapes, the
presets Square and Circle, and the eight further shapes (see "More shapes"), with the chosen one pressed; picking one SHALL keep the tool active with
it. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The inspector
SHALL show the same choices.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in its row
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in its row
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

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
