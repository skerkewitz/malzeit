## ADDED Requirements

### Requirement: Steps beyond the stops
A step of the wheel or the arrow keys from a width beyond the first or last stop SHALL go back to that stop, and one further away SHALL
change nothing.

#### Scenario: A step beyond the stops
- **WHEN** a rectangle 40 wide is selected and the user presses the right arrow on the track, and later the left one
- **THEN** the width stays 40, and then is 24

## MODIFIED Requirements

### Requirement: Line widths
The inspector, the quick bar and the tool option bars of the pen and the highlighter SHALL offer the width where they show line colours for more than texts:
ten stops, 1, 1.5, 2, 3, 4, 6, 8, 12, 16 and 24 canvas units, and any width from 0.5 to 50 in steps
of 0.1. 3 SHALL be the width when the page loads. The highlighter has widths of its own (see "Widths for marks" in `highlighter`).
Texts, notes, diagrams and images have no width.

#### Scenario: Pick a width
- **WHEN** the line tool is active, the user picks 6 in the inspector and draws a line
- **THEN** the line is 6 canvas units wide

#### Scenario: A width from the pen's tool option bar
- **WHEN** the pen is active, the user types 1.5 into the width of the tool option bar and draws a stroke
- **THEN** the stroke is 1.5 canvas units wide, and the inspector shows 1.5

### Requirement: The width control
The width SHALL be a track with the stops, thin on the left and thick on the right, with a knob on the
width, and a field with the exact width, kept within the limits. A click or a drag SHALL pick the nearest stop. Over the
track the wheel SHALL go one stop and not move the board; so SHALL the arrow keys while it has the focus. With Shift these
SHALL go two stops, and a drag SHALL pick only every second one or the last. A width between two stops SHALL put the knob
between them.

#### Scenario: Click a stop
- **WHEN** a rectangle 3 wide is selected and the user clicks the last stop of the track
- **THEN** the rectangle is 24 wide

#### Scenario: Drag with Shift
- **WHEN** a rectangle is selected and the user drags the knob to the stop 6, presses Shift, and drags on to the last stop and back to the stop 2
- **THEN** the width is 6, then 8, then 24 and at last 2

#### Scenario: The wheel
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up twice over the track
- **THEN** the rectangle is 6 wide and the board did not zoom

#### Scenario: The wheel with Shift
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up once with Shift over the track
- **THEN** the rectangle is 6 wide

#### Scenario: Keys
- **WHEN** the track has the focus with 3, and the user presses the right arrow and then Ctrl and the left arrow
- **THEN** the width is 3.9

#### Scenario: Type a width
- **WHEN** a rectangle is selected and the user types 5 into the width's field and presses Enter, then 80
- **THEN** the rectangle is 5 wide with the knob between 4 and 6, then 50 wide
