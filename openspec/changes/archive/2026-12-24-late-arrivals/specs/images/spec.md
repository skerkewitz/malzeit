## MODIFIED Requirements

### Requirement: Paste a picture
When the clipboard holds a picture and no copied malzeit objects, pasting SHALL add the picture
as an image, centred under the pointer when the pointer is over the canvas, otherwise in the
middle of the canvas. The image SHALL be selected and the Select tool active, unless
the user went on meanwhile (see "What is ready late" in `clipboard`). Copied malzeit
objects SHALL win over a picture, and a picture over text. A picture that the clipboard holds
only as a web address SHALL NOT be loaded.

#### Scenario: Paste a screenshot
- **WHEN** the user takes a screenshot of a window with the system's screenshot tool and presses Ctrl+V over the canvas
- **THEN** the board has an image of the screenshot centred under the pointer, and it is selected

#### Scenario: Copy image in a browser
- **WHEN** the user chooses "Copy image" on a picture in another browser tab and pastes into malzeit
- **THEN** the board has an image of that picture

#### Scenario: Windows clipboard history
- **WHEN** the user pastes an earlier screenshot from the Windows clipboard history (Windows+V)
- **THEN** the board has an image of that screenshot

### Requirement: Drop a picture
A PNG, JPEG, GIF, WebP or BMP file dropped onto the canvas SHALL become an image centred where
it was dropped. Several picture files dropped at once SHALL each become an image, placed side
by side from the drop point to the right, and SHALL be selected together, unless the user
went on meanwhile (see "What is ready late" in `clipboard`). Of an animated
picture, the first frame SHALL be taken.

#### Scenario: Drop a screenshot file
- **WHEN** the user drags a PNG file from the file manager onto the canvas
- **THEN** the board has an image of it, centred where it was dropped

#### Scenario: Drop two pictures
- **WHEN** the user drops two JPEG files at once
- **THEN** the board has two images side by side, both selected
