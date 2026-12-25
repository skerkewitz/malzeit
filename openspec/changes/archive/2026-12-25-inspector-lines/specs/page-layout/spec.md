# Spec Delta

## MODIFIED Requirements

### Requirement: The controls around the board
Outside the viewing page and Zen Mode, floating panels SHALL stand around the board: the toolbar at the top centre with
the tool option bar below it, the menu and the board's name at the top left, the view and history controls at the bottom left, and
the inspector on the right. Nothing else SHALL show over the board but the overview map, the search panel, the quick bar, the hint bar, menus, popovers, popups, tooltips, editors,
dialogs, notices and the message about a lost connection.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The tool option bar under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** the tool option bar shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the tool option bar
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's tool option bar shows
