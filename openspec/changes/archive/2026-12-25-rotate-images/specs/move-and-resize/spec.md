## ADDED Requirements

### Requirement: What can be rotated
The selection SHALL be rotatable when it holds at least one image and nothing but images, pen strokes, lines and arrows, none
of them locked. An image SHALL keep how far it is turned as its angle, clockwise about its middle; strokes and connectors SHALL turn by
their points. Notes, diagrams and frames SHALL always stay upright.

#### Scenario: A note stays upright
- **WHEN** an image and a note are selected
- **THEN** there is no rotate handle, More has neither Rotate right nor Rotate left, and Shift+R changes nothing

#### Scenario: A stroke on a photo
- **WHEN** a photo and a pen stroke that circles something on it are selected and the user rotates them
- **THEN** the stroke still circles the same thing on the photo

### Requirement: Rotate by the handle
A selection that can be rotated SHALL have a round rotate handle a little above the middle of the selection border's top edge. Dragging it SHALL
rotate the selection about its middle, following the pointer to a tenth of a degree, and the angle SHALL show beside the handle. With Shift
the angle of a single image SHALL go in steps of 15°, and that of several objects in steps of 15° from where they were. The
whole drag SHALL be one change in the history. Several objects SHALL turn as a whole.

#### Scenario: Rotate freely
- **WHEN** an image is selected and the user drags its rotate handle a quarter of the way round to the right and a little further
- **THEN** the image lies at that angle, its middle where it was, and one Ctrl+Z puts it back

#### Scenario: Steps of 15 degrees
- **WHEN** an image lies at an angle of 7° and the user drags the rotate handle with Shift held
- **THEN** its angle is always a multiple of 15°

#### Scenario: Rotate two images
- **WHEN** two images side by side are selected and the user drags the rotate handle to the right of them with Shift held
- **THEN** one is below the other, each turned by 90°

#### Scenario: Escape during a rotation
- **WHEN** the user drags the rotate handle and presses Escape before the release
- **THEN** the image lies as before the drag and is still selected, and there is no change to undo for it

### Requirement: Rotate by 90 degrees
Rotate right (Shift+R) and Rotate left (Shift+L) SHALL rotate the selection by 90° about its middle, clockwise and
counterclockwise, each as one change. Four turns the same way SHALL give what was there before.

#### Scenario: Rotate right
- **WHEN** an image 400 wide and 300 high is selected and the user presses Shift+R
- **THEN** it takes a place 300 wide and 400 high about the same middle, and the top of its picture is at the right

#### Scenario: Four turns
- **WHEN** the user presses Shift+R four times, or once Shift+R and once Shift+L
- **THEN** the image is as before

### Requirement: Resize something at an angle
A single object at an angle that is no multiple of 90° SHALL be resized along its own sides by the handles at its corners, the
opposite corner staying where it is, without snapping. A selection of several objects with one of them SHALL keep its proportions. An object
at a multiple of 90° SHALL be resized as an upright one.

#### Scenario: Along its own sides
- **WHEN** an image that lies at 30° and does not keep its proportions is selected and the user drags its bottom right corner outwards along its lower side
- **THEN** it is wider along that side, as high as before and at 30°, and its opposite corner is where it was

#### Scenario: Resize an image on its side
- **WHEN** an image that does not keep its proportions is turned by 90° and the user drags its bottom right handle 50 pixels down
- **THEN** it is 50 higher on the board and as wide as before

#### Scenario: One at an angle among others
- **WHEN** an image at 30° and an arrow are selected and the user drags a corner only to the right
- **THEN** the selection keeps its proportions
