## ADDED Requirements

### Requirement: Move the view with fingers
Dragging one finger over the canvas SHALL pan the view. Two fingers SHALL zoom and pan it: the places of the board
under the two fingers SHALL stay under them, within the limits of the zoom. When one of two fingers is lifted, the
other SHALL go on panning without a jump. Further fingers SHALL do nothing. Moving the view with fingers SHALL stop following a person as zooming with the wheel
does (see `presence`).

#### Scenario: One finger
- **WHEN** the pen is active and the user drags one finger over the board
- **THEN** the board moves with the finger, and no stroke is drawn

#### Scenario: Two fingers
- **WHEN** the user puts two fingers on two objects and moves the fingers apart to twice their distance
- **THEN** the zoom doubles, and each object is still under its finger

#### Scenario: One of two fingers is lifted
- **WHEN** the user zooms with two fingers, lifts one and drags the other
- **THEN** the board does not jump, and moves with the finger that is left

### Requirement: Fingers do not change the board
A finger SHALL NOT draw, select, move, write, erase, tick a box or open anything on the canvas, whatever tool is
active, and neither SHALL a tap or a double tap. The others in a room SHALL NOT see a finger as a pointer (see `presence`). The mouse and a pen SHALL work as before on the same device.

#### Scenario: Tap an object
- **WHEN** Select is active and the user taps a sticky note, and then taps it twice
- **THEN** the note is not selected and not opened for writing

#### Scenario: A finger beside the mouse
- **WHEN** the user pans with a finger on a notebook with a touchscreen, and then draws a stroke with the mouse
- **THEN** the board has moved, and the stroke is on it
