# inspector Specification

## Purpose

One place to see and change the attributes of what is selected: a panel on the right edge of
the window, next to the board.

## Requirements

### Requirement: Inspector panel
The page SHALL show the inspector as a panel along the right edge of the window, open when
malzeit is first used. The board SHALL take the rest of the window, so that nothing on it is
hidden under the panel; the toolbar and the zoom display SHALL stay over the board.

#### Scenario: First visit
- **WHEN** the user opens malzeit for the first time in this browser
- **THEN** the inspector is open on the right, and a stroke drawn up to the panel's edge is fully visible

### Requirement: Collapse and expand
A button on the inspector SHALL collapse it to a narrow strip, and a button on the strip SHALL
open it again; the board SHALL grow and shrink with it, and the view SHALL keep the board's
content where it was on the screen. Whether the inspector is collapsed SHALL be kept in the
browser for the next visit.

#### Scenario: Collapse
- **WHEN** the inspector is open and the user clicks its collapse button
- **THEN** the inspector becomes a narrow strip, the board reaches almost to the right edge, and the objects stay where they were on the screen

#### Scenario: Collapsed after a reload
- **WHEN** the user collapses the inspector and reloads the page
- **THEN** the inspector is collapsed

### Requirement: What the inspector shows
When exactly one Mermaid diagram is selected, the inspector SHALL show its source in a text
box, the error line, and a button that opens the source editor. When the selection holds at
least one pen stroke, it SHALL show a "Tidy up" button (see `shape-recognition`). With nothing
selected it SHALL show the board (see "The board in the inspector"); for any other selection,
a short hint of what it shows.

#### Scenario: A diagram selected
- **WHEN** the user selects a Mermaid diagram
- **THEN** the inspector shows its source and an "Open editor" button

#### Scenario: A rectangle selected
- **WHEN** the user selects a rectangle
- **THEN** the inspector shows the hint and no text box

#### Scenario: Strokes selected
- **WHEN** the user selects two pen strokes and a note
- **THEN** the inspector shows the "Tidy up" button

#### Scenario: Nothing selected
- **WHEN** the user clicks on an empty part of the canvas with the Select tool
- **THEN** the inspector shows the board's name and the "New board" button

### Requirement: Keys in the inspector
Keys typed into the inspector's text box SHALL go into the text and SHALL NOT switch tools,
delete objects, undo board changes or move the selection.

#### Scenario: Typing letters and Delete
- **WHEN** a diagram is selected, the user clicks into the inspector's text box and types `r`, then presses Delete
- **THEN** the source changes, the tool is still Select, and the diagram is still on the board and selected

### Requirement: Image details
When exactly one image is selected, the inspector SHALL show, instead of the hint, the image's
ID, its size in pixels, its format and its size in bytes, and fields for its name and
description (see `images`). Keys typed into these fields SHALL go into the text, as in the
inspector's other text box.

#### Scenario: An image selected
- **WHEN** the user selects an image of a screenshot 1920 by 1080 pixels stored as PNG
- **THEN** the inspector shows its ID, "1920 × 1080", "PNG", its size in KB, and empty name and description fields

#### Scenario: Typing a name
- **WHEN** an image is selected and the user types "Delete me" into its name field
- **THEN** the name is "Delete me" and the image is still on the board

### Requirement: The board in the inspector
With nothing selected, the inspector SHALL show the board's name in a text field and a button
that starts a new board (see `board-files`) or, in a room, a new room (see `rooms`). When the
board has no name yet, the field SHALL show the name the next save would use as a placeholder.

#### Scenario: A board without a name
- **WHEN** the user has never saved or opened the board and selects nothing
- **THEN** the name field is empty and shows the name the next save would use

### Requirement: Rename the board in the inspector
A name typed into the inspector's name field SHALL become the board's name: the next save SHALL
use it and the page title SHALL show it. Spaces at either end SHALL be dropped, and an emptied
field SHALL leave the board without a name. Renaming SHALL NOT be a step in the undo history
and SHALL NOT count as an unsaved change.

#### Scenario: Rename the board
- **WHEN** nothing is selected and the user types "architecture" into the name field and saves
- **THEN** the file is named `architecture.malzeit`, and the page title starts with "architecture"

### Requirement: The room link in the inspector
In a room, with nothing selected, the inspector SHALL show the room's link as the link dialog
shows it (see "The link to send" in `rooms`), each link with a button that puts it on the
clipboard.

#### Scenario: Copy the room link
- **WHEN** the user is in a room and selects nothing
- **THEN** the inspector shows the room's link, and its Copy button puts the link on the clipboard
