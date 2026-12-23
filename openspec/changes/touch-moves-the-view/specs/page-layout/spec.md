## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: The controls around the board
The page SHALL place its controls around the board: the toolbar at the top centre with the
active tool's row below it (see `tool-selection`), the menu and the board's name at the top left,
the view and history controls at the bottom left, and the inspector on the right (see
`inspector`), as small floating panels. Nothing else SHALL show over the board but the quick bar
(see `quick-bar`), which shows only with Select and Lasso and so never covers a row, dialogs and
notices. On a device whose main input is a finger the page SHALL be the viewing page instead (see "The viewing page").

#### Scenario: On load
- **WHEN** malzeit is opened on an empty board
- **THEN** the toolbar is at the top centre, the menu and the board's name at the top left, zoom and undo at the bottom left, and the inspector on the right

#### Scenario: The row under the toolbar
- **WHEN** the user picks the shape tool
- **THEN** its row shows centred below the toolbar, without touching it

#### Scenario: The quick bar keeps clear of the row
- **WHEN** a rectangle is selected with its quick bar showing and the user presses P
- **THEN** the quick bar is gone and the pen's row shows
