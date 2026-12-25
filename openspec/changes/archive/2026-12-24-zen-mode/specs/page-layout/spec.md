# page-layout

## MODIFIED Requirements

### Requirement: The controls around the board
Except on the viewing page and in Zen Mode, the page SHALL place its controls around the board as small floating panels: the toolbar at the
top centre with the active tool's row below it (see `tool-selection`), the menu and the board's name at the top left, the
view and history controls at the bottom left, and the inspector on the right (see `inspector`). Nothing else SHALL show over
the board but the quick bar (see `quick-bar`), the line with the keys of the present action, dialogs and notices.

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The row under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** its row shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the row
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's row shows

### Requirement: The controls at the bottom left
At the bottom left of the board the page SHALL show the button for Zen Mode, beside it a zoom out button, the zoom as a percentage
and a zoom in button (see "Show and reset the zoom" in `canvas-navigation`), and beside them an
undo and a redo button (see "Undo and redo" in `undo-history`) and the switches for the grid and for
snapping to objects (see `layout`).

#### Scenario: Bottom left on load
- **WHEN** malzeit is opened on an empty board
- **THEN** the bottom left shows the button for Zen Mode, zoom out, 100% and zoom in, and beside them the undo and redo buttons, the grid switched off and snapping to objects switched on

### Requirement: Where the message about a lost connection shows
The message that the connection is lost SHALL show at the top of the board, centred over it, right below the toolbar, and
below the active tool's row or the row of diagram types while one shows. It SHALL NOT overlap the board's name, the toolbar,
the row, or the people and Share, and SHALL follow in the same moment when the row appears, goes or changes its height. On the
viewing page it SHALL show below the board's name, and in Zen Mode at the top edge.

#### Scenario: The connection is lost while a row shows
- **WHEN** the shape tool is active in a room and the connection is lost, in windows 800, 1024 and 1400 pixels wide, with the inspector open and collapsed
- **THEN** the message is right below the row, and every choice in the row can be clicked

#### Scenario: The row changes
- **WHEN** the connection is lost and the user goes from the shape tool to the pen and then to Select
- **THEN** the message moves up below the pen's row and then below the toolbar, and overlaps neither in any frame

#### Scenario: The message on a phone
- **WHEN** the connection of a phone in a room is lost
- **THEN** the message is centred below the board's name

#### Scenario: The connection is lost in Zen Mode
- **WHEN** Anna is in Zen Mode in a room and her connection is lost
- **THEN** the message is centred at the top of the board, and Zen Mode stays on

## ADDED Requirements

### Requirement: Zen Mode
The button at the bottom left and the key `Z` SHALL switch Zen Mode on, in which the board fills the window without the controls. It
SHALL change only the page of the person who switches it on, SHALL be off after a reload, and SHALL NOT make the browser full
screen. The viewing page SHALL have no Zen Mode.

#### Scenario: Only the board is left
- **WHEN** a rectangle is selected and the user presses Z
- **THEN** no control but the small button shows, the board fills the window, nothing is selected, and what was drawn is where it was

#### Scenario: Switch it on with the button
- **WHEN** the user clicks the button for Zen Mode at the bottom left
- **THEN** Zen Mode is on

#### Scenario: Off after a reload
- **WHEN** the user reloads the page in Zen Mode
- **THEN** the page shows with its controls

#### Scenario: Z in a text
- **WHEN** the user writes in a note, in the name field or in the name of a mind map's node and types "z"
- **THEN** the letter is in the text, and Zen Mode is off

#### Scenario: Present in the room
- **WHEN** Anna and Stefan are in a room and Anna switches Zen Mode on
- **THEN** Stefan keeps his controls, sees Anna among the people and sees her pointer, and Anna sees what he draws

#### Scenario: Follow in Zen Mode
- **WHEN** Anna follows Stefan, switches Zen Mode on, and Stefan pans
- **THEN** Anna's view moves with his, until she pans or zooms herself

### Requirement: What shows in Zen Mode
In Zen Mode the toolbar with its row, the menu and the name, the inspector, the quick bars, the popovers, the controls at the bottom
left, the line with the keys and tooltips SHALL NOT show. Over the board SHALL show only a small button that leaves Zen Mode, notices,
the message about a lost connection, and dialogs.

#### Scenario: Notices show
- **WHEN** Anna is in Zen Mode and her browser stops keeping the board
- **THEN** the notice about it shows

### Requirement: Leave Zen Mode
Escape, `Z` and a small button SHALL leave Zen Mode. The button SHALL be where the one that switches Zen Mode on is, SHALL be faint
until the pointer or the keyboard focus is on it, and SHALL then say what it does and with which key. A screen reader SHALL find it as "Leave Zen Mode". After
leaving, the view SHALL stay where it is and the controls SHALL be back as they were, with the same tool, the pinned quick bars and
popovers, and the inspector open or collapsed as before.

#### Scenario: Leave with a key
- **WHEN** the user pans in Zen Mode and presses Escape, or Z
- **THEN** the controls are back with the same tool, and the view is where the user panned to

#### Scenario: Leave with the button
- **WHEN** the user moves the pointer onto the small button at the bottom left
- **THEN** it says "Leave Zen Mode" with its key, and a click brings the controls back

#### Scenario: Pinned panels come back
- **WHEN** a quick bar is pinned and the user switches Zen Mode on and off
- **THEN** the pinned bar does not show in Zen Mode, and afterwards is where it was

### Requirement: Zen Mode does not change the board
In Zen Mode a drag with the left or the middle button SHALL pan and the wheel SHALL zoom. Clicks, the keys of the board, among
them undo and redo, pasting and dropped files SHALL change nothing. Ctrl+click on a link SHALL open it (see "Opening a link" in `formatted-text`).

#### Scenario: Drag and zoom
- **WHEN** the pen is active and the user drags with the left button in Zen Mode, and turns the wheel
- **THEN** the board moves and zooms, and nothing is drawn

#### Scenario: Keys, pasting and files
- **WHEN** the user presses Ctrl+Z, Ctrl+A and Delete, pastes a text, drops a picture and double-clicks a note in Zen Mode
- **THEN** the board is as it was

### Requirement: What is open when Zen Mode begins
What is being written, cropped or edited, an open menu, popover, row of diagram types, source editor or mind map editor SHALL end as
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
