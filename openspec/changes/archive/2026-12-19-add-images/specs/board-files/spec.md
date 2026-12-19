# Spec Delta

## MODIFIED Requirements

### Requirement: What a file holds
A `.malzeit` file SHALL be JSON that holds a format version and every object on the board in
drawing order, with all its properties, including the ends of lines and arrows stuck to other
objects, and the pictures of its images, each once. It SHALL NOT hold the view, the selection
or the history.

#### Scenario: Everything comes back
- **WHEN** the user saves a board with a stroke, a red thick line, an ellipse, a text, a pink note and an arrow stuck to the note, and opens the file again
- **THEN** the board has the same objects in the same order, and the arrow still sticks to the note

#### Scenario: Images come back
- **WHEN** the user saves a board with a pasted screenshot and a copy of that image, closes the page, and opens the file in another browser
- **THEN** both images show the screenshot, and the file holds the picture once

### Requirement: Open a file
Ctrl+O (Command+O on macOS) and the toolbar's Open button SHALL let the user pick a file; a
`.malzeit` file dropped onto the canvas SHALL be opened as well, while a picture file dropped
onto the canvas SHALL become an image (see `images`). The opened board SHALL replace the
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

## ADDED Requirements

### Requirement: Files older malzeit can open
A board without images SHALL be saved in the format malzeit 0.1.0 reads, so that it opens
there too. Files saved by malzeit 0.1.0 SHALL open as before.

#### Scenario: No images
- **WHEN** the user saves a board with two notes and an arrow
- **THEN** malzeit 0.1.0 opens the file

#### Scenario: With images
- **WHEN** the user saves a board with an image and opens it in malzeit 0.1.0
- **THEN** malzeit 0.1.0 says that a newer malzeit wrote the file
