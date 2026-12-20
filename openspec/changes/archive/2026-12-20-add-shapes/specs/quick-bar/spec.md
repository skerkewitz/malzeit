## ADDED Requirements

### Requirement: Shapes in the quick bar
When the selection holds only shapes, the quick bar SHALL also hold the shape kind and the fill,
each as a button that shows the selected shapes' common value and opens the choices in a small
menu below the button, which closes after a pick (see "Choose the shape" in `shape-tools` and
"Fill colours" in `drawing-style`). A choice SHALL change the selected shapes and become the style for new shapes.

#### Scenario: Two shapes
- **WHEN** a rectangle and a diamond with a light blue fill are selected
- **THEN** the quick bar shows the kind with no kind selected, the fill light blue, the line colours, the widths, and Delete

#### Scenario: Fill from the quick bar
- **WHEN** a rectangle without a fill is selected and the user picks light green from the quick bar's fill
- **THEN** the rectangle is filled light green, and the next shape drawn is too

#### Scenario: A shape and a stroke
- **WHEN** a rectangle and a stroke are selected
- **THEN** the quick bar shows the line colours, the widths and Delete, and no kind or fill
