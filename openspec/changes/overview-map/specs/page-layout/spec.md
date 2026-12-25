# Spec Delta

## MODIFIED Requirements

### Requirement: The controls around the board
Except on the viewing page and in Zen Mode, small floating panels SHALL stand around the board: the toolbar at the top centre with
the tool option bar below it, the menu and the board's name at the top left, the view and history controls at the bottom left, and
the inspector on the right. Nothing else SHALL show over the board but the overview map, the quick bar, the hint bar, menus, popovers, tooltips, the
source and mind map editors, dialogs, notices and the message about a lost connection.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The tool option bar under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** the tool option bar shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the tool option bar
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's tool option bar shows

### Requirement: The controls at the bottom left
At the bottom left of the board the page SHALL show the button for Zen Mode, beside it a zoom out button, the zoom as a percentage
and a zoom in button (see "Show and reset the zoom" in `canvas-navigation`), with them the buttons that show the whole board and the selection (see "Show the whole board" there)
and the one for the overview map (see `overview-map`), and beside them an undo and a redo button (see "Undo and redo" in `undo-history`) and the switches for the grid and for
snapping to objects (see `layout`). In a narrow board the
buttons SHALL be narrower, so that all of them are on a board 360 pixels wide.

#### Scenario: Bottom left on load
- **WHEN** malzeit is opened on an empty board
- **THEN** the bottom left shows the button for Zen Mode, zoom out, 100%, zoom in, the whole board, the selection and the overview map, which is off, and beside them the undo and redo buttons, the grid switched off and snapping to objects switched on

#### Scenario: The bottom left in a narrow board
- **WHEN** the board is 360 pixels wide
- **THEN** every button at the bottom left is on the board

### Requirement: Where the hint bar shows
The hint bar (see `key-hints`) SHALL be at the bottom centre of the board, above the
controls at the bottom left, and above the overview map where it would touch that, and wrap in a narrow window. It SHALL NOT cover any control, and presses and drags SHALL go
through it to the board.

#### Scenario: In a narrow window
- **WHEN** the board is 480 pixels wide and the user has set three corners of a polygon
- **THEN** the hint bar is inside the board and above the controls at the bottom left

#### Scenario: A press on the hint bar
- **WHEN** the hint bar shows and the user clicks in the middle of it to set a corner of a polygon
- **THEN** the corner is set there

### Requirement: Where a notice shows
A notice SHALL show at the bottom centre of the board, above the controls at the bottom left. It SHALL NOT overlap a quick
bar, a pinned one included, the hint bar, the overview map, or the message about a lost connection. When one of them would come to lie where the notice is, the notice SHALL move up or down
to a free place in the same moment, and not be pushed along step by step. Otherwise it SHALL stay where it is, also when what it gave way to is gone. Popups the quick bar opens MAY lie over it.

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
left, the overview map, the hint bar and tooltips SHALL NOT show. Over the board SHALL show only a small button that leaves Zen Mode, notices,
the message about a lost connection, and dialogs.

#### Scenario: Notices show
- **WHEN** Anna is in Zen Mode and her browser stops keeping the board
- **THEN** the notice about it shows

### Requirement: Zen Mode does not change the board
In Zen Mode a drag with the left or the middle button SHALL pan and the wheel SHALL zoom, and `1` SHALL show the whole board. Clicks, the other keys of the board, among
them undo and redo, pasting and dropped files SHALL change nothing. Ctrl+click on a link SHALL open it (see "Opening a link in Zen Mode" in `formatted-text`).

#### Scenario: Drag and zoom
- **WHEN** the pen is active and the user drags with the left button in Zen Mode, and turns the wheel
- **THEN** the board moves and zooms, and nothing is drawn

#### Scenario: Keys, pasting and files
- **WHEN** the user presses Ctrl+Z, Ctrl+A and Delete, pastes a text, drops a picture and double-clicks a note in Zen Mode
- **THEN** the board is as it was

#### Scenario: The whole board in Zen Mode
- **WHEN** the user has panned away in Zen Mode and presses 1, then 2 and W
- **THEN** all objects are in the window, Zen Mode stays on, and no overview map shows, then or after leaving

## ADDED Requirements

### Requirement: Where the overview map is
The overview map (see `overview-map`) SHALL be at the bottom right of the board, beside the inspector. It SHALL NOT overlap the controls at the bottom left, the toolbar, the tool option bar, the hint bar,
a notice, the message about a lost connection, or a quick bar or popover that is placed at the selection. Where there is no room beside the controls at the bottom left, it SHALL be above them,
and in a window too low for that it SHALL NOT show, and its button SHALL say so. What the user drags onto it, and what opens for a moment, MAY lie over it. The viewing page SHALL have no overview map.

#### Scenario: The overview map beside the inspector
- **WHEN** the overview map shows and the user collapses the inspector, and then makes the window 800 pixels wide with the inspector open
- **THEN** the map is in the bottom right corner of the board each time, first beside the controls at the bottom left and then above them

#### Scenario: The quick bar beside the overview map
- **WHEN** an object is selected so that its quick bar would lie over the overview map
- **THEN** the quick bar is on the board without touching the map

#### Scenario: The hint bar and a notice beside the overview map
- **WHEN** the board is 560 pixels wide, the overview map shows, a notice shows and the user drags a rectangle
- **THEN** the hint bar and the notice overlap neither the map nor each other

#### Scenario: No room for the overview map
- **WHEN** the overview map is on and the window gets only 260 pixels high
- **THEN** it does not show, the tooltip of its button says that there is no room, and it is back in a higher window

#### Scenario: No overview map on a phone
- **WHEN** the overview map is on in a browser whose main input becomes a finger
- **THEN** the viewing page shows without it
