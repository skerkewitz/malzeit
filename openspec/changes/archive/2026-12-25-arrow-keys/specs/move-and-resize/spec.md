## ADDED Requirements

### Requirement: Move with the arrow keys
With the Select or Lasso tool, an arrow key SHALL move the selection by 1 canvas unit in its direction, and with Shift by 10, at every zoom and
without snapping. A key held down SHALL go on moving. While an image is cropped, an arrow key SHALL end that first.

#### Scenario: One unit and ten
- **WHEN** the grid is on, the zoom is not 100%, a rectangle is selected, and the user presses the right arrow key and then Shift and the down arrow key
- **THEN** the rectangle is 1 canvas unit further right and 10 further down

### Requirement: What the arrow keys move
The arrow keys SHALL move what a drag of the selection moves, with the same effect on groups, frames and stuck ends. Locked objects SHALL stay, and
so SHALL a connector with a stuck end that is selected alone.

#### Scenario: What goes along
- **WHEN** a frame with a note and a group beside it are selected, an arrow leads from the note to a rectangle that is not, and the user presses an arrow key
- **THEN** the frame, the note and the group move by one step, and the arrow still sticks to the note and to the rectangle, which stays

#### Scenario: Locked and stuck
- **WHEN** a locked note, or an arrow that sticks to a shape, is selected alone and the user presses the arrow keys
- **THEN** it stays where it is, and the arrow still sticks

### Requirement: Where the arrow keys do not move anything
The arrow keys SHALL do nothing to the board during a drag, in Zen Mode and on the viewing page (see `page-layout`), and SHALL keep their own
meaning in a field, an open menu, an editor and a focused control.

#### Scenario: The keys belong to something else
- **WHEN** a note is selected and the user presses arrow keys while writing in it, in the open More menu, on a focused button, during a drag of the note, or in Zen Mode
- **THEN** the keys do not move the note

### Requirement: A run of arrow keys
Presses of the arrow keys that follow each other SHALL be one move, also in different directions and with and without Shift. It SHALL end half a
second after the last arrow key was released, or before that when the user does anything else. In a room the others SHALL see each step as it
happens (see "Changes reach everyone as they happen" in `shared-board`).

#### Scenario: Steps in a room
- **WHEN** Stefan holds an arrow key with a note selected
- **THEN** Anna sees the note move while he holds it, and her board gets one change after he lets go

### Requirement: Frames and a run of arrow keys
When a run of arrow keys ends, the objects SHALL belong to the frame they are in then (see `frames`), as after a drag. Until then the frame they
would go into SHALL be highlighted.

#### Scenario: Past a frame
- **WHEN** the user holds an arrow key until a note has gone across a frame and out at its other side
- **THEN** the note is in no frame, and one Ctrl+Z puts it back

#### Scenario: Into a frame
- **WHEN** the user moves a note with the arrow keys until its middle is in a frame, and pauses
- **THEN** the note belongs to the frame
