# Delta: page-layout

## ADDED Requirements

### Requirement: Where the message about a lost connection shows
The message that the connection is lost SHALL show at the top of the board, centred over it, right below the toolbar, and
below the active tool's row or the row of diagram types while one shows. It SHALL NOT overlap the board's name, the toolbar,
the row, or the people and Share, and SHALL follow in the same moment when the row appears, goes or changes its height. On the
viewing page it SHALL show below the board's name.

#### Scenario: The connection is lost while a row shows
- **WHEN** the shape tool is active in a room and the connection is lost, in windows 800, 1024 and 1400 pixels wide, with the inspector open and collapsed
- **THEN** the message is right below the row, and every choice in the row can be clicked

#### Scenario: The row changes
- **WHEN** the connection is lost and the user goes from the shape tool to the pen and then to Select
- **THEN** the message moves up below the pen's row and then below the toolbar, and overlaps neither in any frame

#### Scenario: The message on a phone
- **WHEN** the connection of a phone in a room is lost
- **THEN** the message is centred below the board's name

### Requirement: What the message about a lost connection gives way to
When a quick bar would come to lie where the message about a lost connection is, the message SHALL move below the bar in the
same moment, and not be pushed along step by step, and SHALL go back once its usual place is free. Popups MAY lie over it.
Presses SHALL go through it to the board.

#### Scenario: The quick bar comes to the message
- **WHEN** the connection is lost and the user drags the quick bar by its grip onto the message and away again
- **THEN** in every frame the two do not overlap, the message is below the bar while the bar has its place, and at the end it is back

#### Scenario: A popup over the message
- **WHEN** the message is right below the quick bar and the user opens the bar's More menu
- **THEN** the menu's items can be clicked where it lies over the message

#### Scenario: Draw through the message
- **WHEN** the connection is lost and the user starts a stroke with the pen on the message
- **THEN** the stroke is drawn

## MODIFIED Requirements

### Requirement: Where a notice shows
A notice SHALL show at the bottom centre of the board, above the controls at the bottom left. It SHALL NOT overlap a quick
bar, a pinned one included, a line with keys, or the message about a lost connection. When one of them would come to lie where the notice is, the notice SHALL move up or down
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

#### Scenario: A notice in a low window
- **WHEN** the window is 330 pixels high, a notice shows while the connection is lost, and the user picks the shape tool, whose row pushes the message about the connection down to the notice
- **THEN** the notice moves out of the message's way, and the message stands right below the row
