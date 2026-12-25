# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Where the keys of the present action show`
- TO: `### Requirement: Where the hint bar shows`

- FROM: `### Requirement: The row stays under the toolbar`
- TO: `### Requirement: The tool option bar stays under the toolbar`

## MODIFIED Requirements

### Requirement: The controls around the board
Except on the viewing page and in Zen Mode, the page SHALL place its controls around the board as small floating panels: the toolbar at the
top centre with the tool option bar below it (see `tool-selection`), the menu and the board's name at the top left, the
view and history controls at the bottom left, and the inspector on the right (see `inspector`). Nothing else SHALL show over
the board but the quick bar (see `quick-bar`), the hint bar, dialogs and notices.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The tool option bar under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** the tool option bar shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the tool option bar
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's tool option bar shows

### Requirement: Controls do not draw
Clicks and drags on the toolbar, the tool option bar, the menu, the name field, the bottom left
controls, the quick bar and its popovers SHALL NOT draw on the canvas below them.

#### Scenario: Click the menu button
- **WHEN** the pen is active and the user clicks the menu button
- **THEN** nothing is drawn and the menu opens

#### Scenario: Click a toolbar button
- **WHEN** the user clicks a toolbar button
- **THEN** nothing is drawn on the canvas

#### Scenario: Click the pen's tool option bar
- **WHEN** the pen is active and the user clicks the red colour in the tool option bar
- **THEN** nothing is drawn, and the pen is still active with red

### Requirement: Tooltips
Every control of the toolbar, the tool option bar, the menu and name at the top left, the
bottom left controls, the quick bar with its popovers, and every button of the inspector SHALL
have a tooltip with its name and, when it has a key, the key in a badge beside the name. Where
the current setting of a tool or a choice matters, a second, smaller line SHALL show it. Which
controls need none is in "Controls without a tooltip". No control SHALL use the
browser's own tooltip.

#### Scenario: Name and key
- **WHEN** the pointer rests on the eraser's button
- **THEN** its tooltip shows "Eraser" and the key E

#### Scenario: A control that cannot be used
- **WHEN** there is nothing to undo and the pointer rests on the undo button
- **THEN** its tooltip shows "Undo" and the key Ctrl+Z (Command on macOS)

#### Scenario: The setting in the second line
- **WHEN** the pen draws in red and the pointer rests on its button
- **THEN** the tooltip shows "Pen", the key P, and below them "Red, width 3"

#### Scenario: No native tooltips
- **WHEN** any tool is active or a rectangle is selected
- **THEN** no control on the page has a tooltip of the browser's

### Requirement: Where a tooltip goes
A tooltip SHALL go above its control, or below it when there is no room above, inside the window,
with an arrow at the control. It SHALL NOT cover its control, and SHALL let clicks through to
what is below it.

#### Scenario: Above, or below at the top
- **WHEN** the pointer rests on the redo button at the bottom left, then on the pen's button at the top
- **THEN** the first tooltip is above its button, the second below its button

#### Scenario: Clicks go through
- **WHEN** the pen's tooltip hangs over the pen's tool option bar
- **THEN** a click there reaches the bar

### Requirement: Keys shown while a mind map is edited
While the mind map editor is open, the hint bar SHALL show its keys:
those for a selected node, while a node is named those for naming, and while one is dragged the one that gives the drag up. It SHALL NOT cover the
controls at the bottom left. A click on it SHALL NOT draw or change the selection.

#### Scenario: The keys change while naming
- **WHEN** the mind map editor is open and the user presses F2
- **THEN** the hint bar shows the keys that finish a name instead of those for a selected node

#### Scenario: The key while a node is dragged
- **WHEN** the user drags a node of a mind map onto another one
- **THEN** the hint bar says that Esc leaves the node where it is, and Escape does that

### Requirement: Where the hint bar shows
The hint bar (see `key-hints`) SHALL be at the bottom centre of the board, above the
controls at the bottom left, and wrap in a narrow window. It SHALL NOT cover any control, and presses and drags SHALL go
through it to the board.

#### Scenario: In a narrow window
- **WHEN** the board is 480 pixels wide and the user has set three corners of a polygon
- **THEN** the hint bar is inside the board and above the controls at the bottom left

#### Scenario: A press on the hint bar
- **WHEN** the hint bar shows and the user clicks in the middle of it to set a corner of a polygon
- **THEN** the corner is set there

### Requirement: Switch the key hints
Key hints in the menu SHALL switch the hint bar off and on, and show which it is. It SHALL be on in a new
browser, and the browser SHALL remember the choice.

#### Scenario: Switch them off
- **WHEN** the user chooses Key hints in the menu, reloads the page and draws a rectangle
- **THEN** no hint bar shows, and the menu says that they are off

### Requirement: The controls at the top keep clear of each other
The toolbar, the menu with the board's name, and the collapsed inspector's bar at the top right SHALL NOT overlap. The
toolbar SHALL be centred over the board as long as it keeps a small gap to the other two, and otherwise move aside just as
far as needed. Only when there is no room for that either SHALL the name get shorter, down to a least width, cut off
with an ellipsis while it is not being edited. This SHALL follow at once when any of them, the board or the name changes.

#### Scenario: The toolbar moves aside
- **WHEN** the window is 1100 pixels wide with the inspector open, and the board has no name yet
- **THEN** the toolbar stands right of the name with a small gap, and the pen's tool option bar is centred below the toolbar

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
- **THEN** the toolbar is below the menu and the name, the tool option bar below the toolbar, and the quick bar of a selection at the top is below the toolbar

### Requirement: The tool option bar stays under the toolbar
The tool option bar SHALL be centred below the toolbar wherever the toolbar is, as far as the board's edges allow, and SHALL
stay inside the board.

#### Scenario: The tool option bar at the board's edge
- **WHEN** the window is 1024 pixels wide with the inspector open, the toolbar has moved aside, and the user picks the shape tool, whose tool option bar is wider than the toolbar
- **THEN** the whole bar is on the board, below the toolbar

### Requirement: Where a notice shows
A notice SHALL show at the bottom centre of the board, above the controls at the bottom left. It SHALL NOT overlap a quick
bar, a pinned one included, the hint bar, or the message about a lost connection. When one of them would come to lie where the notice is, the notice SHALL move up or down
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

### Requirement: Where the message about a lost connection shows
The message that the connection is lost SHALL show at the top of the board, centred over it, right below the toolbar, and
below the tool option bar while it shows. It SHALL NOT overlap the board's name, the toolbar,
the tool option bar, or the people and Share, and SHALL follow in the same moment when the bar appears, goes or changes its height. On the
viewing page it SHALL show below the board's name, and in Zen Mode at the top edge.

#### Scenario: The connection is lost while the tool option bar shows
- **WHEN** the shape tool is active in a room and the connection is lost, in windows 800, 1024 and 1400 pixels wide, with the inspector open and collapsed
- **THEN** the message is right below the bar, and every choice in it can be clicked

#### Scenario: The tool option bar changes
- **WHEN** the connection is lost and the user goes from the shape tool to the pen and then to Select
- **THEN** the message moves up below the pen's tool option bar and then below the toolbar, and overlaps neither in any frame

#### Scenario: The message on a phone
- **WHEN** the connection of a phone in a room is lost
- **THEN** the message is centred below the board's name

#### Scenario: The connection is lost in Zen Mode
- **WHEN** Anna is in Zen Mode in a room and her connection is lost
- **THEN** the message is centred at the top of the board, and Zen Mode stays on

### Requirement: What shows in Zen Mode
In Zen Mode the toolbar, the tool option bar, the menu and the name, the inspector, the quick bars, the popovers, the controls at the bottom
left, the hint bar and tooltips SHALL NOT show. Over the board SHALL show only a small button that leaves Zen Mode, notices,
the message about a lost connection, and dialogs.

#### Scenario: Notices show
- **WHEN** Anna is in Zen Mode and her browser stops keeping the board
- **THEN** the notice about it shows

### Requirement: What is open when Zen Mode begins
What is being written, cropped or edited, an open menu, popover, diagram types, source editor or mind map editor SHALL end as
by a click beside it before the controls go, and what was typed SHALL be kept. When that asks a question, such as which of two texts to
keep, Zen Mode SHALL begin after the answer. While a dialog waits for an answer, `Z` SHALL NOT switch Zen Mode on.

#### Scenario: A note open for writing
- **WHEN** the user has typed "Plan" into a new note and clicks the button for Zen Mode
- **THEN** the note says "Plan" and is not open, and Zen Mode is on

#### Scenario: Editors and menus
- **WHEN** a source editor with new text, a mind map editor with a name being typed, cropping or the picker of a colour is open and the user switches Zen Mode on
- **THEN** it closes, the board has what was typed or picked, and it is not open again after leaving

#### Scenario: A question first
- **WHEN** Anna writes in a note that Stefan changed meanwhile and clicks the button for Zen Mode
- **THEN** she is asked which text to keep, and Zen Mode begins after her answer
