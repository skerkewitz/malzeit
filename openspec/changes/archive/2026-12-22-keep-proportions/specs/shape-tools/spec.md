## MODIFIED Requirements

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the shape tool is active, its row
below the toolbar (see "A row of choices for the active tool" in `tool-selection`) SHALL show the
six shapes and the two presets Square and Circle, with the chosen one pressed; picking one SHALL
keep the shape tool active with that shape. The chosen shape SHALL be kept for the page visit; it
starts as the rectangle. The inspector SHALL show the same choices as well.

#### Scenario: Pick the cloud
- **WHEN** the user picks the shape tool and clicks the cloud in its row
- **THEN** the shape tool is active, its button shows a cloud, and the next drag draws a cloud

#### Scenario: The chooser does not draw
- **WHEN** the shape tool is active and the user clicks the diamond in its row
- **THEN** nothing is drawn and the shape tool is still active, with the diamond

## ADDED Requirements

### Requirement: Square and Circle
Square SHALL draw a rectangle and Circle an ellipse, each in a box whose sides are the larger of
the two dragged distances, without Shift, and each with Keep proportions on (see
`move-and-resize`). Every other entry of the chooser SHALL draw a shape with Keep proportions off.

#### Scenario: Draw a circle
- **WHEN** the shape tool with Circle is active and the user drags 120 pixels right and 80 pixels down
- **THEN** an ellipse 120 by 120 that keeps its proportions is on the board, and a resize to the right alone keeps it a circle

#### Scenario: Draw a square
- **WHEN** the shape tool with Square is active and the user drags 80 pixels right and 120 pixels down
- **THEN** a rectangle 120 by 120 with sharp corners that keeps its proportions is on the board

### Requirement: Square or Circle for a selected shape
Picking Square or Circle in the quick bar or the inspector while shapes are selected SHALL turn
them into a rectangle or an ellipse whose sides are as long as their shorter side, about their
centre, with Keep proportions on (see `move-and-resize`). Picking the rectangle, the rounded box
or the ellipse SHALL switch Keep proportions off; the diamond, the cylinder and the cloud SHALL
leave it as it is.

#### Scenario: Rectangle to square
- **WHEN** a rectangle 200 wide and 100 high with its top left corner at (0, 0) and the text "ok?" is selected and the user picks Square in the inspector
- **THEN** it is a rectangle 100 by 100 with its top left corner at (50, 0) that shows "ok?" and keeps its proportions, and picking the rectangle switches Keep proportions off and leaves it 100 by 100

### Requirement: The shape a square or circle shows
In the quick bar and the inspector, a selected rectangle without a radius and a selected ellipse
SHALL show as Square or Circle when they keep their proportions and their sides are equal, and as
the rectangle or the ellipse otherwise.

#### Scenario: A circle shows as a circle
- **WHEN** an ellipse 100 by 100 that keeps its proportions is selected
- **THEN** the inspector's shapes show Circle as chosen, and after Keep proportions is switched off they show the ellipse
