# Spec Delta

## MODIFIED Requirements

### Requirement: The quick bar at the selection
While objects are selected with the Select or Lasso tool, a quick bar SHALL show just above the
selection, below it when there is no room above, and always inside the board's area, and far
enough away to leave the connect dots around a shape or note free (see `connect-from-dots`). It SHALL
follow the selection when the selection or the view moves. It SHALL be hidden while the user
drags, draws, pans or writes a text or note, and
while the menu at an arrow's end is open.

#### Scenario: Select a rectangle
- **WHEN** the user selects a rectangle in the middle of the board
- **THEN** the quick bar shows just above the rectangle

#### Scenario: No room above
- **WHEN** the user selects a rectangle at the top edge of the board
- **THEN** the quick bar shows below the rectangle

#### Scenario: Hidden while moving
- **WHEN** the user drags the selected rectangle
- **THEN** the quick bar is hidden during the drag and shows above the rectangle's new place after it

#### Scenario: Clear of the connect dots
- **WHEN** the user selects a rectangle in the middle of the board
- **THEN** the quick bar is above the rectangle's top connect dot and does not cover it

### Requirement: The menu at an arrow's end
The menu that offers what to add at the end of an arrow (see "Choose what comes at the end" in
`connect-from-dots`) SHALL show beside that end, inside the board's area, and SHALL follow it when the
view moves.

#### Scenario: Menu near the edge
- **WHEN** the user drags an arrow from a connect dot to 10 pixels from the right edge of the board and releases it
- **THEN** the whole menu shows inside the board's area
