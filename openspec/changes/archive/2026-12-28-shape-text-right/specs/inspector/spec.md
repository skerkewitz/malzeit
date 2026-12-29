# inspector Delta

## MODIFIED Requirements

### Requirement: The popup of Layout
For shapes the popup of Layout SHALL show the alignment, Left, Centre or Right, and the fit, Shrink, Grow or Overflow, with one sentence that says what the chosen fit does. For texts it SHALL show
their width. The tool of new shapes or texts SHALL have no such row.

#### Scenario: What a fit does
- **WHEN** a rectangle with a long sentence is selected, and the user opens Layout and picks Grow
- **THEN** the shape gets as tall as its text needs, the row says Centred, grows, and the popup says that the shape gets taller with its text

#### Scenario: The row says right
- **WHEN** a rectangle with a text is selected, and the user opens Layout and picks the third alignment
- **THEN** it is the one that looks selected, and the row says Right, shrinks
