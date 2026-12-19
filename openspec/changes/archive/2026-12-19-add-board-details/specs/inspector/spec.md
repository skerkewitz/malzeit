# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
