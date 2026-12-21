# page-layout Delta

## MODIFIED Requirements

### Requirement: The controls at the bottom left
At the bottom left of the board the page SHALL show a zoom out button, the zoom as a percentage
and a zoom in button (see "Show and reset the zoom" in `canvas-navigation`), and beside them an
undo and a redo button (see "Undo and redo" in `undo-history`) and the switches for the grid and for
snapping to objects (see `layout`).

#### Scenario: Bottom left on load
- **WHEN** malzeit is opened on an empty board
- **THEN** the bottom left shows zoom out, 100% and zoom in, and beside them the undo and redo buttons, the grid switched off and snapping to objects switched on
