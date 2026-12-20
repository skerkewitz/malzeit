## MODIFIED Requirements

### Requirement: The controls around the board
The page SHALL place its controls around the board: the toolbar at the top centre with the
active tool's row below it (see `tool-selection`), the menu and the board's name at the top left,
the view and history controls at the bottom left, and the inspector on the right (see
`inspector`), as small floating panels. Nothing else SHALL show over the board but the quick bar
(see `quick-bar`), which shows only with Select and Lasso and so never covers a row, dialogs and
notices.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The row under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** its row shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the row
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's row shows

### Requirement: Controls do not draw
Clicks and drags on the toolbar, the active tool's row, the menu, the name field, the bottom left
controls, the quick bar and its popovers SHALL NOT draw on the canvas below them.

#### Scenario: Click the menu button
- **WHEN** the pen is active and the user clicks the menu button
- **THEN** nothing is drawn and the menu opens

#### Scenario: Click a toolbar button
- **WHEN** the user clicks a toolbar button
- **THEN** nothing is drawn on the canvas

#### Scenario: Click the pen's row
- **WHEN** the pen is active and the user clicks the red colour in its row
- **THEN** nothing is drawn, and the pen is still active with red
