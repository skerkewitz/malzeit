## ADDED Requirements

### Requirement: Duplicate
Ctrl+D (Command+D on macOS) SHALL add copies of the selected objects 40 board units to the right
of the selection's bounds, as one change that one undo removes. The copies SHALL be selected and
the Select tool active. Copies keep their connections as pasted copies do, an image's copy SHALL
use the same picture, and the system clipboard SHALL NOT change. The board SHALL take Ctrl+D with
nothing selected too, doing nothing, and SHALL leave it to a text being written.

#### Scenario: Duplicate a rectangle
- **WHEN** a rectangle is selected and the user presses Ctrl+D
- **THEN** the board has two rectangles of the same size, the copy 40 units to the right of the original, and only the copy is selected

#### Scenario: Duplicate twice makes a row
- **WHEN** a rectangle is selected and the user presses Ctrl+D twice
- **THEN** the board has three rectangles side by side with gaps of 40 units, and the last one is selected

#### Scenario: Duplicate a connected pair
- **WHEN** a rectangle and an arrow stuck to it are selected and the user presses Ctrl+D
- **THEN** the copy of the arrow is stuck to the copy of the rectangle

#### Scenario: Undo a duplicate
- **WHEN** the user duplicates two notes and presses Ctrl+Z
- **THEN** both copies are gone and the originals are unchanged

#### Scenario: Duplicate leaves the clipboard
- **WHEN** the user copies a note, selects a rectangle, presses Ctrl+D and then Ctrl+V
- **THEN** the paste adds a note, not a rectangle

#### Scenario: Duplicate an image
- **WHEN** an image is selected and the user presses Ctrl+D
- **THEN** the copy shows the same picture and the board's file stores the picture once

#### Scenario: Ctrl+D with nothing selected
- **WHEN** nothing is selected and the user presses Ctrl+D on the board
- **THEN** the board does not change and the browser does not handle the key

#### Scenario: Ctrl+D while writing
- **WHEN** the user is writing in a note and presses Ctrl+D
- **THEN** no object is added and the note is still open for writing
