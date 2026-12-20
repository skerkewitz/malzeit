## MODIFIED Requirements

### Requirement: Open a file
Ctrl+O (Command+O on macOS) and Open in the menu (see `page-layout`) SHALL let the user pick a
file; a `.malzeit` file dropped onto the canvas SHALL be opened as well, while a picture file
dropped onto the canvas SHALL become an image (see `images`). The opened board SHALL replace the
current one, with nothing selected. The browser's own open-file action SHALL NOT run.

#### Scenario: Open with the button
- **WHEN** the board has a stroke and the user opens a file that holds two notes
- **THEN** the board has the two notes and no stroke

#### Scenario: Drop a file
- **WHEN** the user drags a `.malzeit` file from the file manager onto the canvas
- **THEN** the board shows the file's objects

#### Scenario: Drop a picture
- **WHEN** the board has a stroke and the user drags a PNG file onto the canvas
- **THEN** the board has the stroke and an image of the PNG

#### Scenario: Open with Ctrl+O
- **WHEN** the user is writing a text on the board, presses Ctrl+O, agrees to replace the board and picks a file that holds two notes
- **THEN** the board has the two notes, and the browser's own open-file action did not run

### Requirement: Files that cannot be opened
A file that is not a malzeit board, that a newer version of malzeit wrote, or that holds an
object malzeit cannot draw SHALL NOT be opened: a message SHALL say why, and the board SHALL
stay as it was.

#### Scenario: A picture
- **WHEN** the user opens a PNG file
- **THEN** a message says that the file is not a malzeit board, and the board is unchanged

#### Scenario: A newer format
- **WHEN** the user opens a file whose format version is higher than this malzeit knows
- **THEN** a message says that a newer malzeit wrote the file, and the board is unchanged

#### Scenario: An object malzeit cannot draw
- **WHEN** the user opens a `.malzeit` file that holds an object of a type malzeit does not know
- **THEN** a message says that the file holds something malzeit cannot draw, and the board is unchanged
