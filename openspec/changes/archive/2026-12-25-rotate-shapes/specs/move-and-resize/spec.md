## ADDED Requirements

### Requirement: The rotate handle of a shape
The rotate handle of a single shape SHALL be further out than the connect dot at the same side, so that a press on either means only that one.

#### Scenario: Turn the pointer of a knob
- **WHEN** a small bar is selected and the user drags its rotate handle
- **THEN** the bar follows the pointer to any angle, and no connector starts at the connect dot below the handle

### Requirement: New objects start upright
A new shape or text SHALL be upright, whatever was turned before it.

#### Scenario: Draw a shape after rotating one
- **WHEN** the user turns a rectangle by 30° and then draws another one
- **THEN** the new rectangle is upright

### Requirement: The sides of a text at an angle
The left and right side of a text at an angle SHALL be those where its lines begin and end, and a drag on one SHALL set the width along
the lines, the opposite side staying where it is. The side SHALL snap while it is level or upright on the board, and not at other angles.

#### Scenario: Drag the side of a text that runs upwards
- **WHEN** a text with a width runs upwards and the user drags its upper side on the board 40 pixels up
- **THEN** its lines are 40 longer, and its lower side on the board is where it was

### Requirement: The corners of a polygon at an angle
The handles on the corners and sides of a polygon at an angle SHALL be where these are on the board. A drag, a new corner and a removed one
SHALL work as on an upright polygon: the other corners stay where they are on the board, and the angle stays.

#### Scenario: Move a corner of a polygon at an angle
- **WHEN** a triangle lies at 30° and the user drags one of its corners
- **THEN** that corner is where the pointer is, the other two are where they were, and the angle is 30°

### Requirement: The ends of an arc at an angle
The angles of an arc SHALL count from its own top, before the turn, in the inspector as well. The handles at its start and end SHALL be where
these are on the board, and a dragged one SHALL go to where the pointer is.

#### Scenario: Set the end of an arc at an angle
- **WHEN** an arc lies at 90° and the user drags the handle at its end to straight below its middle
- **THEN** it ends there, the inspector shows 90 as its end, and it lies at 90° as before

## MODIFIED Requirements

### Requirement: What can be rotated
The selection SHALL be rotatable when it holds at least one image, shape or text and nothing but these, pen strokes, lines and arrows, none
of them locked. An image, a shape of any kind and a text SHALL keep how far they are turned as their angle, clockwise about their middle; strokes and connectors SHALL turn by
their points. The text in a shape SHALL turn with it. Notes, diagrams and frames SHALL always stay upright.

#### Scenario: A note stays upright
- **WHEN** an image and a note are selected
- **THEN** there is no rotate handle, More has neither Rotate right nor Rotate left, and Shift+R changes nothing

#### Scenario: A stroke on a photo
- **WHEN** a photo and a pen stroke that circles something on it are selected and the user rotates them
- **THEN** the stroke still circles the same thing on the photo

#### Scenario: Rotate a shape with its text
- **WHEN** a rectangle with a text is selected and the user presses Shift+L
- **THEN** the rectangle is on its side about the same middle, and its text runs upwards in it

#### Scenario: Shapes and texts turn as a whole
- **WHEN** a rectangle, a text beside it and an arrow between them are selected and the user presses Shift+R
- **THEN** the text is below the rectangle, both are turned by 90°, and the arrow still runs between them

### Requirement: Rotate by the handle
A selection that can be rotated SHALL have a round rotate handle a little above the middle of the selection border's top edge. Dragging it SHALL
rotate the selection about its middle, following the pointer to a tenth of a degree, and the angle SHALL show beside the handle. With Shift
the angle of a single object SHALL go in steps of 15°, and that of several objects in steps of 15° from where they were. The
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
