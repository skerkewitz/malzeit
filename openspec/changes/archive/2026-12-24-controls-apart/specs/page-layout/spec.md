# Delta: page-layout

## ADDED Requirements

### Requirement: The controls at the top keep clear of each other
The toolbar, the menu with the board's name, and the collapsed inspector's bar at the top right SHALL NOT overlap. The
toolbar SHALL be centred over the board as long as it keeps a small gap to the other two, and otherwise move aside just as
far as needed. Only when there is no room for that either SHALL the name get shorter, down to a least width, cut off
with an ellipsis while it is not being edited. This SHALL follow at once when any of them, the board or the name changes.

#### Scenario: The toolbar moves aside
- **WHEN** the window is 1100 pixels wide with the inspector open, and the board has no name yet
- **THEN** the toolbar stands right of the name with a small gap, and the pen's row is centred below the toolbar

#### Scenario: A long name gets shorter
- **WHEN** the window is 1024 pixels wide with the inspector open, and the board gets a name of 50 letters
- **THEN** the name ends in an ellipsis before the toolbar, and the toolbar is wholly on the board

#### Scenario: Collapsed in a room
- **WHEN** the window is 1024 pixels wide, the inspector is collapsed and more people join the room
- **THEN** the toolbar covers neither the name nor the people and Share

#### Scenario: Resize the window
- **WHEN** the window gets narrower and wider again
- **THEN** in every frame the toolbar covers neither the name nor the collapsed inspector's bar, and at the end it is centred again

### Requirement: A board too narrow for one line
In a board too narrow for the toolbar beside the shortest name, the toolbar SHALL be centred on a second line below the
menu, and quick bars placed at a selection SHALL keep below it. In a board narrower than the toolbar, the toolbar MAY be cut off at the right.

#### Scenario: Too narrow for one line
- **WHEN** the window is 800 pixels wide with the inspector open
- **THEN** the toolbar is below the menu and the name, its row below the toolbar, and the quick bar of a selection at the top is below the toolbar

### Requirement: The row stays under the toolbar
The active tool's row SHALL be centred below the toolbar wherever the toolbar is, as far as the board's edges allow, and SHALL
stay inside the board.

#### Scenario: The row at the board's edge
- **WHEN** the window is 1024 pixels wide with the inspector open, the toolbar has moved aside, and the user picks the shape tool, whose row is wider than the toolbar
- **THEN** the whole row is on the board, below the toolbar

### Requirement: The toolbar rests while the name is written
While the user writes in the name field, the toolbar SHALL stay where it is, and the field SHALL grow no further than
the gap before the toolbar. Once the field is left, the toolbar SHALL take its place for the new name.

#### Scenario: Write a long name
- **WHEN** the window is 1100 pixels wide with the inspector open, and the user types a name of 50 letters into the name field and presses Enter
- **THEN** the toolbar does not move while the user types, the field never reaches it, and after Enter the toolbar stands right of the longer name

### Requirement: Where a notice shows
A notice SHALL show at the bottom centre of the board, above the controls at the bottom left. It SHALL NOT overlap a quick
bar, a pinned one included, or a line with keys. When one of them would come to lie where the notice is, the notice SHALL move up or down
to a free place in the same moment, and not be pushed along step by step. Otherwise it SHALL stay where it is, also when what it gave way to is gone. Popups the quick bar opens MAY lie over it.

#### Scenario: A notice while the selection is low
- **WHEN** a selection's quick bar is at the bottom centre of the board and a notice shows
- **THEN** the notice is above or below the quick bar without touching it, and every button of the bar can be clicked

#### Scenario: The quick bar comes to the notice
- **WHEN** a notice shows and the user drags the quick bar by its grip through the notice's place
- **THEN** in every frame the two do not overlap, and the notice moves once when the bar reaches it, not along with the bar

#### Scenario: A notice and the keys
- **WHEN** a notice shows and the user draws an arrow, so that the line with the keys shows
- **THEN** the notice does not overlap the line or the controls at the bottom left, and does not move

#### Scenario: A popup over the notice
- **WHEN** a notice shows right above the quick bar and the user opens the bar's More menu, which opens upwards
- **THEN** the menu's items can be clicked where it lies over the notice
