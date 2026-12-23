## MODIFIED Requirements

### Requirement: Shapes in the quick bar
When the selection holds only shapes, the quick bar SHALL also hold the shape kind and the fill,
each as a button that shows the selected shapes' common value. The kind SHALL open the choices in a
small menu below the button, which closes after a pick (see "Choose the shape" in `shape-tools`),
the fill the palette (see "The palette" in `drawing-style`). A choice SHALL change the selected
shapes and become the style for new shapes.

#### Scenario: Two shapes
- **WHEN** a rectangle and a diamond with a light blue fill are selected
- **THEN** the quick bar shows the kind with no kind selected, the fill light blue, the line colour, the widths, Align and Delete

#### Scenario: Fill from the quick bar
- **WHEN** a rectangle without a fill is selected and the user picks light green from the quick bar's fill
- **THEN** the rectangle is filled light green, and the next shape drawn is too

#### Scenario: A shape and a stroke
- **WHEN** a rectangle and a stroke are selected
- **THEN** the quick bar shows the line colour, the widths, Align and Delete, and no kind or fill

### Requirement: The line colour in the quick bar
The quick bar's line colour SHALL be one button that shows the colour the objects share as a
ring, a neutral ring when they differ, and names the colour in its tooltip, or its hex value when the
palette does not have it. It SHALL follow directly after the fill, which shows a filled swatch. The
note colours SHALL stay side by side, a button each, with the button for all others after them.

#### Scenario: Fill and line colour alike
- **WHEN** a rectangle drawn in blue with a light blue fill is selected
- **THEN** the fill button shows a filled light blue square and the line colour button a blue ring with no fill inside

#### Scenario: Note colours in the bar
- **WHEN** one note is selected
- **THEN** the quick bar shows the six note colours side by side, More colours, Delete and More, and no Line colour button

### Requirement: The line colour menu
The line colour button SHALL open the palette (see "The palette" in `drawing-style`) below it, or above
it when there is no room below, with the shared colour marked. It SHALL close after a pick, on Escape
and on a press outside.

#### Scenario: The line colour menu
- **WHEN** a red rectangle and a blue stroke are selected and the user opens Line colour in their quick bar
- **THEN** the button's tooltip says Mixed, and the palette shows its three rows with no colour marked

#### Scenario: The menu at the bottom
- **WHEN** a rectangle at the bottom edge of the board is selected and the user opens Line colour in its quick bar
- **THEN** the palette opens above the button and is wholly inside the window
