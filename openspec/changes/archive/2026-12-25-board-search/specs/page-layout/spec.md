# Spec Delta

## MODIFIED Requirements

### Requirement: The controls around the board
Outside the viewing page and Zen Mode, floating panels SHALL stand around the board: the toolbar at the top centre with
the tool option bar below it, the menu and the board's name at the top left, the view and history controls at the bottom left, and
the inspector on the right. Nothing else SHALL show over the board but the overview map, the search panel, the quick bar, the hint bar, menus, popovers, tooltips, editors,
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

### Requirement: The menu
A menu button at the top left SHALL open a menu with Open, Save, Export, Find on the board, Insert legend and New board, in a room New room
instead of it, What shapes mean (see `shape-meanings` for both), Keyboard shortcuts, Key hints and last About malzeit, each item showing its key
where it has one. Choosing an item SHALL do what its key does and close the menu. Escape or a click elsewhere SHALL close the menu without doing anything.

#### Scenario: Save from the menu
- **WHEN** the board has a rectangle and the user opens the menu and chooses Save
- **THEN** a `.malzeit` file with the rectangle is downloaded and the menu is closed

#### Scenario: Keys shown
- **WHEN** the user opens the menu
- **THEN** Open shows Ctrl+O, Save shows Ctrl+S, Export shows Ctrl+Shift+E (Command on macOS), Find on the board shows Ctrl+F and Keyboard shortcuts shows ?

#### Scenario: Close without choosing
- **WHEN** the menu is open and the user presses Escape
- **THEN** the menu closes and nothing else happens

### Requirement: Where a notice shows
A notice SHALL show at the bottom centre of the board, above the controls at the bottom left. It SHALL NOT overlap a quick
bar, a pinned one included, the hint bar, the overview map, the search panel, or the message about a lost connection. When one of them would come to lie where the notice is, the notice SHALL move up or down
to a free place in the same moment, not step by step. Otherwise it SHALL stay, also when what it gave way to is gone. Popups of the quick bar MAY lie over it.

#### Scenario: A notice while the selection is low
- **WHEN** a selection's quick bar is at the bottom centre of the board and a notice shows
- **THEN** the notice is above or below the quick bar without touching it, and every button of the bar can be clicked

#### Scenario: The quick bar comes to the notice
- **WHEN** a notice shows and the user drags the quick bar by its grip through the notice's place
- **THEN** in every frame the two do not overlap, and the notice moves once when the bar reaches it, not along with the bar

#### Scenario: A notice and the hint bar
- **WHEN** a notice shows and the user draws an arrow, so that the hint bar shows
- **THEN** the notice does not overlap the hint bar or the controls at the bottom left, and does not move

#### Scenario: A popup over the notice
- **WHEN** a notice shows right above the quick bar and the user opens the bar's More menu, which opens upwards
- **THEN** the menu's items can be clicked where it lies over the notice

#### Scenario: A notice in a low window
- **WHEN** the window is 330 pixels high, a notice shows while the connection is lost, and the user picks the shape tool, whose tool option bar pushes the message about the connection down to the notice
- **THEN** the notice moves out of the message's way, and the message stands right below the bar

### Requirement: What shows in Zen Mode
In Zen Mode the toolbar, the tool option bar, the menu and the name, the inspector, the quick bars, the popovers, the controls at the bottom
left, the overview map, the search panel, the hint bar and tooltips SHALL NOT show. Over the board SHALL show only a small button that leaves Zen Mode, notices,
the message about a lost connection, and dialogs.

#### Scenario: Notices show
- **WHEN** Anna is in Zen Mode and her browser stops keeping the board
- **THEN** the notice about it shows

### Requirement: What the message about a lost connection gives way to
When a quick bar or the search panel would come to lie where the message about a lost connection is, the message SHALL move below it in the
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

## ADDED Requirements

### Requirement: Where the search panel is
The search panel (see `board-search`) SHALL be at the left edge of the board, below the menu and the board's name, and below the toolbar where that is on a line of its own. Where the tool option
bar reaches so far to the left, the panel SHALL be below that. The viewing page SHALL have no search.

#### Scenario: The search panel and the controls
- **WHEN** the search is open in windows 660, 800, 1024 and 1400 pixels wide, and the user goes from Select to the pen and to the shape tool, with and without the overview map
- **THEN** the panel overlaps none of the controls

#### Scenario: No search on a phone
- **WHEN** the board is open in a browser whose main input is a finger and Ctrl+F is pressed
- **THEN** there is no search panel

### Requirement: What keeps clear of the search panel
The search panel SHALL NOT overlap another control, a notice, the message about a lost connection, or a quick bar or popover that is placed at the selection. What the user drags onto it, and
menus and popups, which open for a moment, MAY lie over it.

#### Scenario: The quick bar beside the search panel
- **WHEN** an object near the top left is selected, so that its quick bar would lie where the search panel is, and the user opens the search
- **THEN** the two do not overlap, and every button of the quick bar can be clicked
