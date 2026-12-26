# page-layout Specification

## Purpose

Where malzeit's controls are on the page, so that what is used every minute is at hand and what
is used once a session stays out of the way of the drawing.

## Requirements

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

### Requirement: The menu
A menu button at the top left SHALL open a menu with Open, Save, Description and tags, Export, Find on the board, Insert legend and New board, in a room New room
instead of it, User guide, What shapes mean (see `shape-meanings` for it and the legend), Keyboard shortcuts, Key hints and last About malzeit,
each item showing its key where it has one. Choosing an item SHALL do what its key does and close the menu. Escape or a click elsewhere SHALL close the menu without doing anything.

#### Scenario: Save from the menu
- **WHEN** the board has a rectangle and the user opens the menu and chooses Save
- **THEN** a `.malzeit` file with the rectangle is downloaded and the menu is closed

#### Scenario: Keys shown
- **WHEN** the user opens the menu
- **THEN** Open shows Ctrl+O, Save shows Ctrl+S, Export shows Ctrl+Shift+E (Command on macOS), Find on the board shows Ctrl+F and Keyboard shortcuts shows ?

#### Scenario: Close without choosing
- **WHEN** the menu is open and the user presses Escape
- **THEN** the menu closes and nothing else happens

### Requirement: The board's name at the top left
Beside the menu button the page SHALL show the board's name in a field the user can type into.
When the board has no name yet, the field SHALL show the name the next save would use as a
placeholder.

#### Scenario: A board without a name
- **WHEN** the user has never saved, opened or named the board
- **THEN** the name field at the top left is empty and shows the name the next save would use

### Requirement: Rename the board
A name typed into the name field SHALL become the board's name: the next save SHALL use it (see
"File name" in `board-files`) and the page title SHALL show it. Spaces at either end SHALL be
dropped, and an emptied field SHALL leave the board without a name. Enter and Escape SHALL leave
the field. Renaming SHALL NOT be a step in the undo history and SHALL NOT count as an unsaved
change.

#### Scenario: Rename the board
- **WHEN** the user types "architecture" into the name field at the top left and saves
- **THEN** the file is named `architecture.malzeit`, and the page title starts with "architecture"

#### Scenario: Not a change to the board
- **WHEN** the user has just saved the board, renames it to "  api  " and then opens a file
- **THEN** the name was "api", and opening the file asks no question about unsaved changes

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

### Requirement: The controls at the bottom left
At the bottom left of the board the page SHALL show the button for Zen Mode, beside it the zoom with its two buttons (see
`canvas-navigation`), the buttons for the whole board, the selection and the overview map (see `overview-map`), and beside them an undo and a redo button (see "Undo and redo" in `undo-history`) and the switches for the grid and for
snapping to objects (see `layout`). In a narrow board the
buttons SHALL be narrower, so that all of them are on a board 360 pixels wide.

#### Scenario: Bottom left on load
- **WHEN** malzeit is opened on an empty board
- **THEN** the bottom left shows the button for Zen Mode, zoom out, 100%, zoom in, the whole board, the selection and the overview map, which is off, and beside them the undo and redo buttons, the grid switched off and snapping to objects switched on

#### Scenario: The bottom left in a narrow board
- **WHEN** the board is 360 pixels wide
- **THEN** every button at the bottom left is on the board

### Requirement: Keys go into a focused text field
While the user writes in a text field, which is the board's name field, a text box or field of
the inspector or of a popover, or a text, note or shape open for writing on the board, the keys
SHALL go into that text: the tool keys, the space bar, Delete, Backspace and Ctrl+Z SHALL NOT
switch tools, pan the view, delete or move objects, or undo board changes.

#### Scenario: Typing letters and Delete
- **WHEN** a rectangle is selected and the user types `r` into the name field and presses Delete
- **THEN** the name ends in "r", the tool has not changed, and the rectangle is still on the board

#### Scenario: Typing letters and Delete in the inspector
- **WHEN** a diagram is selected, the user clicks into the inspector's text box and types `r`, then presses Delete
- **THEN** the source changes, the tool is still Select, and the diagram is still on the board and selected

#### Scenario: Letter in a note
- **WHEN** the user is writing in a note and types "a b r"
- **THEN** the note's text is "a b r", the view has not panned, and the note tool is still active

#### Scenario: Space in a text
- **WHEN** the user is writing a text and types "a b"
- **THEN** the text is "a b" and the view does not pan

#### Scenario: Letters and Delete
- **WHEN** the user writes in a rectangle and types `r`, then presses Delete
- **THEN** the text ends in "r", the rectangle is still on the board, and the tool has not changed

### Requirement: The version in the menu
The menu's item About malzeit SHALL show the version of the page itself, such as `v0.3.1`, also
when the server runs another one by now, and SHALL open the server's info page (see "The info
page" in `server`) in a new tab, so that the board stays open.

#### Scenario: Which version is this
- **WHEN** the user opens the menu
- **THEN** its last item is About malzeit with the version

#### Scenario: Open the info page from the menu
- **WHEN** the user has drawn a rectangle and chooses About malzeit
- **THEN** the info page opens in a new tab, and the board with the rectangle stays as it was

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

### Requirement: When a tooltip shows
A tooltip SHALL show when the pointer has rested on its control for about 400 ms or the control
gets the keyboard focus, and at once when the pointer comes from a control whose tooltip showed.
It SHALL go when the pointer or the focus leaves, on a press and on Escape, which does what it
does without a tooltip. Touch SHALL show none.

#### Scenario: After a delay, then at once
- **WHEN** the pointer rests on the text tool's button and then moves to the note tool's
- **THEN** the first tooltip shows after the delay, the second at once

#### Scenario: With the keyboard
- **WHEN** the user moves the focus to the note tool's button with Tab
- **THEN** its tooltip shows, and a screen reader gets the key and the setting as the button's description

#### Scenario: What hides it
- **WHEN** a rectangle is selected, a tooltip shows, and the user presses Escape
- **THEN** the tooltip is gone and nothing is selected, as without a tooltip

#### Scenario: No tooltip on touch
- **WHEN** the user taps the eraser's button on a touch screen
- **THEN** the eraser is active and no tooltip shows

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
controls at the bottom left, and above the overview map where it would touch that, and wrap in a narrow window. It SHALL NOT cover any control, and presses and drags SHALL go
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

### Requirement: The viewing page
On a device whose main input is a finger, as the browser reports it, the board SHALL fill the whole window. Over it
the page SHALL show only the board's name at the top left, with the words "View only", the zoom with its two buttons at the bottom
left, large enough for a finger, and dialogs and notices. The name SHALL NOT be a field. When the browser reports another main input, the page SHALL
change over without being loaded again, and the board and the view SHALL stay.

#### Scenario: Open a room on a phone
- **WHEN** a user opens a room's link on a phone and types a screen name
- **THEN** all of the board shows over the whole window, with its name and the zoom, and without the toolbar and the inspector

#### Scenario: A notebook with a touchscreen
- **WHEN** malzeit is opened on a notebook whose main input is a touchpad and that also has a touchscreen
- **THEN** the whole page shows, with the toolbar and the inspector

### Requirement: The viewing page does not change the board
On the viewing page every press on the canvas SHALL move the view, and the keys that change the board, pasting and
dropping files SHALL do nothing. Joining a room SHALL work as on the whole page (see `rooms`), and changes of
others SHALL show.

#### Scenario: A colleague draws
- **WHEN** Anna looks at a room on her phone and Stefan draws a rectangle on his notebook
- **THEN** Anna sees the rectangle

#### Scenario: A keyboard at the tablet
- **WHEN** a tablet shows the viewing page and the user presses Ctrl+A and Delete, or pastes a text
- **THEN** the board is as it was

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

### Requirement: The toolbar rests while the name is written
While the user writes in the name field, the toolbar SHALL stay where it is, and the field SHALL grow no further than
the gap before the toolbar. Once the field is left, the toolbar SHALL take its place for the new name.

#### Scenario: Write a long name
- **WHEN** the window is 1100 pixels wide with the inspector open, and the user types a name of 50 letters into the name field and presses Enter
- **THEN** the toolbar does not move while the user types, the field never reaches it, and after Enter the toolbar stands right of the longer name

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
In Zen Mode the toolbar, the tool option bar, the menu and the name, the inspector, the quick bars, the popovers, the controls at the bottom
left, the overview map, the search panel, the hint bar and tooltips SHALL NOT show. Over the board SHALL show only a small button that leaves Zen Mode, notices,
the message about a lost connection, and dialogs.

#### Scenario: Notices show
- **WHEN** Anna is in Zen Mode and her browser stops keeping the board
- **THEN** the notice about it shows

### Requirement: Leave Zen Mode
Escape (in the order of `giving-up`), `Z` and a small button SHALL leave Zen Mode. The button SHALL be where the one that switches Zen Mode on is, SHALL be faint
until the pointer or the keyboard focus is on it, and SHALL then say what it does and with which key. A screen reader SHALL find it as "Leave Zen Mode". After
leaving, the view SHALL stay and the controls SHALL be back as they were, with the tool, the pinned quick bars and
popovers and the inspector, open or collapsed.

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
In Zen Mode a drag with the left button SHALL draw with the laser pointer or, after `K`, pan (see `laser-pointer`); a trail is not on the board. The middle
button SHALL pan, the wheel SHALL zoom, and `1` SHALL show the whole board. Clicks, the other keys of the board, among
them undo and redo, pasting and dropped files SHALL change nothing. Ctrl+click on a link SHALL open it (see "Opening a link in Zen Mode" in `formatted-text`).

#### Scenario: Drag and zoom
- **WHEN** the pen is active and the user drags in Zen Mode with the left and with the middle button, turns the wheel, presses `K` and drags with the left button
- **THEN** the first drag moves nothing, the others move the board and the wheel zooms, and nothing is drawn on the board

#### Scenario: Keys, pasting and files
- **WHEN** the user presses Ctrl+Z, Ctrl+A and Delete, pastes a text, drops a picture and double-clicks a note in Zen Mode
- **THEN** the board is as it was

#### Scenario: The whole board in Zen Mode
- **WHEN** the user has panned away in Zen Mode and presses 1, then 2 and W
- **THEN** all objects are in the window, Zen Mode stays on, and no overview map shows, then or after leaving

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

### Requirement: Controls without a tooltip
A button that bears its name and has nothing more to tell, such as a diagram type, Add grid or Custom…, MAY have no
tooltip. An item of an open menu that shows its name and key itself SHALL have none, and one that is only an icon SHALL
have one.

#### Scenario: A name or an icon in a menu
- **WHEN** the menu at an arrow's end is open and the pointer rests on the cloud, and then on Same again
- **THEN** the cloud has the tooltip "Cloud", and Same again has none

### Requirement: Where the overview map is
The overview map (see `overview-map`) SHALL be at the bottom right of the board, beside the inspector. Where there is no room beside the controls at the bottom left, it SHALL be above them,
and in a window too low for that it SHALL NOT show, and its button SHALL say so. The viewing page SHALL have no overview map.

#### Scenario: The overview map beside the inspector
- **WHEN** the overview map shows and the user collapses the inspector, and then makes the window 800 pixels wide with the inspector open
- **THEN** the map is in the bottom right corner of the board each time, first beside the controls at the bottom left and then above them

#### Scenario: No room for the overview map
- **WHEN** the overview map is on and the window gets only 200 pixels high
- **THEN** it does not show, the tooltip of its button says that there is no room, and it is back in a higher window

#### Scenario: No overview map on a phone
- **WHEN** the overview map is on in a browser whose main input is a finger
- **THEN** the viewing page shows without it

### Requirement: What keeps clear of the overview map
The overview map SHALL NOT overlap another control, a notice, the message about a lost connection, or a quick bar or popover that is placed at the selection. What the user drags onto
it, and what opens for a moment or in a window of its own, MAY lie over it.

#### Scenario: The quick bar beside the overview map
- **WHEN** an object is selected so that its quick bar would lie over the overview map
- **THEN** the quick bar is on the board without touching the map

#### Scenario: The hint bar and a notice beside the overview map
- **WHEN** the board is 560 pixels wide, the overview map shows, a notice shows and the user drags a rectangle
- **THEN** the hint bar and the notice overlap neither the map nor each other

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

### Requirement: The user guide in the menu
The menu's item User guide SHALL open malzeit's user guide on the web in a new tab, so that the board stays open. The page
SHALL NOT ask the guide's site for anything before the item is chosen, and SHALL NOT tell the site the address it was opened from,
which in a room is the room's link.

#### Scenario: Open the user guide
- **WHEN** a person in a room chooses User guide in the menu
- **THEN** the guide opens in a new tab, its site is not told where the person came from, the menu is closed, and the room stays open

#### Scenario: Nothing is asked for before the click
- **WHEN** the user opens the menu and closes it again without choosing
- **THEN** the page has asked no host but its own server for anything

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

### Requirement: No grids in Zen Mode
In Zen Mode the board's grid and the layout grids of frames SHALL NOT be drawn. That SHALL change no setting: the others in the room SHALL see
their grids as before, and after leaving the grids SHALL show as the board has them. On the viewing page they SHALL be drawn.

#### Scenario: The grids go and come back
- **WHEN** the board's grid is on, a frame has columns, and the user switches Zen Mode on and off
- **THEN** neither the grid nor the columns show in Zen Mode, both show after it, and nothing on the board has changed

#### Scenario: A grid that is off stays off
- **WHEN** the board's grid is off and the user switches Zen Mode on and off
- **THEN** no grid shows, in Zen Mode or after it

#### Scenario: The others keep their grids
- **WHEN** Anna and Stefan are in a room with the grid on, Tom looks at it on his phone, and Anna switches Zen Mode on
- **THEN** Stefan and Tom still see the grid, and Anna does not
