## ADDED Requirements

### Requirement: How a picture sits in its box
Every image SHALL have a mode: Fill, the mode of a new image, where the picture covers the box
with its proportions, centred, and what sticks out is cut off; Fit, where the whole picture
shows with its proportions, centred, and the rest of the box is empty; or Crop, where the
picture keeps the size and place it was given and the box is a window onto it. The mode and the
crop SHALL be saved with the board and shared in a room.

#### Scenario: A new image is in Fill
- **WHEN** the user pastes a screenshot
- **THEN** the image is in Fill, and the file holds no mode for it

#### Scenario: Fill covers the box
- **WHEN** an image of a 400 by 300 screenshot in Fill is resized to 400 by 150
- **THEN** the middle of the screenshot fills the box, and its top and bottom are cut off

#### Scenario: Fit shows the whole picture
- **WHEN** an image of a 400 by 300 screenshot in Fit is resized to 400 by 150
- **THEN** the whole screenshot shows, 200 by 150 in the middle of the box, and the sides are empty

#### Scenario: Crop keeps the picture where it is
- **WHEN** an image in Crop is made smaller from its bottom right corner
- **THEN** the picture stays where it was on the board, and less of it shows

### Requirement: Cropping
Crop in the image's quick bar, a double-click on the image, or choosing Crop as its mode SHALL
open cropping, starting from what the image showed. While cropping, the whole picture SHALL
show, dimmed outside the box, and the box keeps its handles. A drag on the picture SHALL move
it, a drag on its corner SHALL scale it with its proportions. Enter, Escape or a press elsewhere
SHALL end cropping; all of it SHALL be one change in the history.

#### Scenario: Move the picture
- **WHEN** the user clicks Crop in an image's quick bar and drags the picture 50 left and 30 up
- **THEN** the picture moves inside the box, the part now outside the box shows dimmed, and after Enter it is cut off

#### Scenario: Scale the picture
- **WHEN** the user double-clicks an image and drags a corner of its picture inwards
- **THEN** the picture becomes smaller with its proportions, and the box stays as it was

#### Scenario: End with Enter
- **WHEN** the user moves the picture twice while cropping and presses Enter
- **THEN** cropping ends, and the image keeps the last place of its picture

#### Scenario: Undo cropping
- **WHEN** the user crops an image in Fill, ends cropping and presses Ctrl+Z
- **THEN** the image is in Fill again, as before cropping

#### Scenario: End with a click elsewhere
- **WHEN** the user moves the picture while cropping and clicks the empty board
- **THEN** cropping ends, the picture stays where it was put, and nothing is selected

#### Scenario: Crop starts from what was shown
- **WHEN** the user chooses Crop for an image in Fill whose box is flatter than its picture
- **THEN** the image shows the same part of the picture as before, now in Crop
