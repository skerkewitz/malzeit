# Spec Delta

## ADDED Requirements

### Requirement: Where the hierarchy panel is
The button that opens the hierarchy panel (see `hierarchy`) SHALL be in the middle of the left edge of the board while the panel is closed. The docked panel SHALL be at the left edge, from below the menu, and below the search panel while that shows, to above the controls
at the bottom left. The floating panel SHALL be moved by its grip, made higher by its lower edge, and stay inside the board.

#### Scenario: The docked panel and the controls
- **WHEN** the docked hierarchy panel is open in a window 1400 pixels wide, and the user opens the search
- **THEN** the panel overlaps neither the menu, the toolbar, the search panel nor the controls at the bottom left

#### Scenario: The floating panel in a smaller window
- **WHEN** the floating hierarchy panel is at the right side of the board and the window gets narrower
- **THEN** the whole panel is still on the board

### Requirement: When the hierarchy panel does not show
Neither the hierarchy panel nor its button SHALL show on the viewing page, in Zen Mode or while a mind map is edited. An open panel SHALL be back afterwards.

#### Scenario: The hierarchy and Zen Mode
- **WHEN** the hierarchy panel is open and the user turns Zen Mode on and off again
- **THEN** it does not show in Zen Mode, and is there afterwards

### Requirement: What keeps clear of the docked hierarchy panel
A quick bar or popover that is placed at the selection, a notice, the hint bar and the message about a lost connection SHALL NOT overlap the docked hierarchy panel where there is room beside it. They MAY lie over the floating one.

#### Scenario: The quick bar beside the docked panel
- **WHEN** the docked hierarchy panel is open and an object right beside it is selected
- **THEN** the quick bar does not overlap the panel
