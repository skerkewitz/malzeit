## MODIFIED Requirements

### Requirement: Choose the shape
The shape tool's button SHALL show the chosen shape. While the tool is active, its row below the
toolbar SHALL show the shapes with a meaning (see `shape-meanings`), the six plain shapes and the
presets Square and Circle, with the chosen one pressed; picking one SHALL keep the tool active with
it. The chosen shape SHALL be kept for the page visit; it starts as the rectangle. The inspector
SHALL show the same choices.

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
other plain shape SHALL take the radius away. What picking a shape with a meaning does is in
`shape-meanings`.

#### Scenario: Rectangle to diamond
- **WHEN** a rectangle with the text "ok?" and an arrow stuck to it is selected and the user picks the diamond in the quick bar
- **THEN** a diamond in the rectangle's box shows "ok?", and the arrow still sticks to it

#### Scenario: Ellipse to rounded box
- **WHEN** an ellipse filled light blue is selected and the user picks the rounded box in the inspector
- **THEN** it is a rectangle filled light blue with a radius of 16 on all corners, and picking the rectangle makes its corners sharp

### Requirement: The shape a rectangle shows
In the quick bar and the inspector, a selected rectangle without a meaning SHALL show as a
rounded box when it has a radius on any corner, and as a rectangle otherwise. A shape with a meaning
SHALL show as that meaning.

#### Scenario: A rectangle with a radius shows as a rounded box
- **WHEN** a rectangle is selected and the user gives it a radius of 4 in the inspector
- **THEN** the inspector's shapes show the rounded box as chosen

### Requirement: The shape a square or circle shows
In the quick bar and the inspector, a selected rectangle without a radius or a meaning and a
selected ellipse SHALL show as Square or Circle when they keep their proportions and their sides are equal, and as
the rectangle or the ellipse otherwise.

#### Scenario: A circle shows as a circle
- **WHEN** an ellipse 100 by 100 that keeps its proportions is selected
- **THEN** the inspector's shapes show Circle as chosen, and after Keep proportions is switched off they show the ellipse
