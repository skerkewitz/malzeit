## MODIFIED Requirements

### Requirement: Cropping
Crop in the image's quick bar, a double-click on the image, Enter with only it selected, or choosing Crop as its mode SHALL
open cropping from what the image showed. While cropping, the whole picture SHALL show,
dimmed outside the box. A drag on the picture SHALL move it, a drag on its corner SHALL scale
it with its proportions, and Reset SHALL fit it into the box as Fit does. Enter, Escape or a
press elsewhere SHALL end cropping; all of it SHALL be one change in the history.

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

#### Scenario: Reset the crop
- **WHEN** the user moves the picture of an image 400 by 150 while cropping and clicks Reset in its quick bar
- **THEN** the whole picture shows, 200 by 150 in the middle of the box, and the image stays in Crop

#### Scenario: Crop starts from what was shown
- **WHEN** the user chooses Crop for an image in Fill whose box is flatter than its picture
- **THEN** the image shows the same part of the picture as before, now in Crop
