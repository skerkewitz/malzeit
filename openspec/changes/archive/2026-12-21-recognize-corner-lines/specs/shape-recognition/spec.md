## MODIFIED Requirements

### Requirement: Strokes become shapes
While live recognition is on, a pen stroke SHALL be replaced by a line, arrow, line with corners,
rectangle or ellipse when the user releases the button, if it looks like one. The shape SHALL take
the stroke's colour and width and its place in the drawing order; a rectangle or ellipse SHALL
have no fill and a solid outline. A stroke that looks like none of these, a stroke less than 24
screen pixels across, and a dot made by a click, SHALL stay as drawn.

#### Scenario: A scribble
- **WHEN** live recognition is on and the user writes a word with the pen
- **THEN** the strokes stay as drawn

#### Scenario: A small o
- **WHEN** live recognition is on and the user writes an "o" 15 screen pixels across
- **THEN** it stays as drawn

#### Scenario: A dot
- **WHEN** live recognition is on and the user clicks with the pen
- **THEN** the board holds a dot

#### Scenario: A box while a fill is chosen
- **WHEN** live recognition is on, light blue is the chosen fill, and the user draws a rough box with the pen
- **THEN** the stroke becomes a rectangle without a fill

### Requirement: Which shape a stroke becomes
A stroke SHALL become a line when it is close to straight, and an arrow when it is a line that
ends in a head drawn in the same stroke; the line or arrow SHALL run between the stroke's ends,
the arrow pointing at the end with the head. A stroke SHALL become a rectangle when it is
closed with four corners and sides close to horizontal and vertical, and an ellipse when it is
closed and round; either SHALL fill the box the stroke spans.

#### Scenario: A rough box
- **WHEN** live recognition is on and the user draws a closed box with wobbly sides and releases the button
- **THEN** the stroke is replaced by a rectangle of the box it spans, in the stroke's colour and width

#### Scenario: A wobbly circle
- **WHEN** live recognition is on and the user draws a closed round loop and releases the button
- **THEN** the stroke is replaced by an ellipse filling the box it spans

#### Scenario: A straight-ish line
- **WHEN** live recognition is on and the user draws a nearly straight stroke and releases the button
- **THEN** the stroke is replaced by a line between its two ends

#### Scenario: An arrow in one stroke
- **WHEN** live recognition is on and the user draws a line and, without releasing, the two sides of a head at its end
- **THEN** the stroke is replaced by an arrow from the line's start to the head

#### Scenario: A tilted box
- **WHEN** live recognition is on and the user draws a closed box whose sides lean far from horizontal and vertical
- **THEN** the stroke is replaced by one line through its corners, not by a rectangle

### Requirement: Tidy up a selection
"Tidy up" SHALL turn every pen stroke of the selection that looks like a line, arrow, line with
corners, rectangle or ellipse into that shape, by the same rules as live recognition, and SHALL
turn a line and a head stroke of the selection whose point is at one of the line's ends into an
arrow. It SHALL work whether live recognition is on or off.

#### Scenario: Tidy up a sketch
- **WHEN** live recognition is off, the user has drawn a box, a circle and a word with the pen, selects all and clicks Tidy up
- **THEN** the box is a rectangle, the circle an ellipse, the word stays strokes, and all of them are selected

## ADDED Requirements

### Requirement: Lines with corners
A stroke that is no line, arrow or rectangle and is made of a few straight runs with clear
corners SHALL become one straight connector through a control point at each corner, open or
closed, with its runs straightened and any gap left open. It SHALL have at most four corners,
each run at least an eighth of the stroke and at least 48 screen pixels long, and no turn that
doubles back. A closed stroke with only sharp corners SHALL be one before it is an ellipse.

#### Scenario: A sloppy open box
- **WHEN** live recognition is on and the user draws a box in one stroke with leaning sides and a gap at the top left
- **THEN** the stroke is replaced by one line of four straight segments with the same gap

#### Scenario: An L
- **WHEN** live recognition is on and the user draws a stroke down and then to the right
- **THEN** the stroke is replaced by one line with a sharp corner where it turned

#### Scenario: A tick
- **WHEN** live recognition is on and the user draws a tick 40 screen pixels across
- **THEN** it stays as drawn

#### Scenario: A curved run
- **WHEN** live recognition is on and the user draws a stroke that runs straight and then bends round in an arc
- **THEN** the stroke stays as drawn

### Requirement: A head on a line with corners
A head drawn as the user's next stroke at an end of a recognised line with corners, or selected
with it for Tidy up, SHALL turn it into an arrow with the same control points, pointing at that
end; the head SHALL open back along the line's segment at that end.

#### Scenario: Head on an L
- **WHEN** live recognition is on, the user draws an L that becomes a line with a corner, then draws a head at its right end
- **THEN** the board holds one arrow with that corner, pointing right, and no stroke
