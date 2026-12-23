## MODIFIED Requirements

### Requirement: How a frame's grids look
Squares SHALL show as thin lines and columns and rows as filled bands, each in its grid's colour, any
colour (see "The palette" in `drawing-style`), and its opacity, 0 to 100%. The opacity in the colour
picker SHALL be that same value. Later grids in the list SHALL show over earlier ones. A new grid of
squares SHALL be black at 10%. Grids SHALL show only inside their frame.

#### Scenario: Red columns
- **WHEN** a frame has a grid of red columns at 10%
- **THEN** a column shows light red, a gutter white, and nothing is drawn outside the frame

#### Scenario: A grid in a colour of its own
- **WHEN** the user opens More grid colours for a grid at 10%, then Custom…, types `#7048e8` into Hex and 40 as the opacity, and closes the picker
- **THEN** the grid has the colour `#7048e8` and its Opacity field shows 40, as one change
