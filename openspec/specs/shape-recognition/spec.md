# shape-recognition Specification

## Purpose
Turning rough pen strokes into clean lines, arrows, rectangles and ellipses, live while drawing
or afterwards on a selection, so that a sketch made with the pen alone ends up tidy.

## Requirements

### Requirement: Switch for live recognition
The toolbar SHALL have a switch that turns live shape recognition on and off, and the pen's tool option bar
(see "The tool option bar" in `tool-selection`) SHALL show the same switch: a
click on either SHALL change both. It SHALL look pressed while recognition is on and name what
it does when the pointer rests on it. Live recognition SHALL be off when malzeit is first used,
and the browser SHALL keep the choice for the next visit. The switch SHALL NOT change the active
tool.

#### Scenario: Off at first
- **WHEN** malzeit is used for the first time and the user draws a rough box with the pen
- **THEN** the board holds a stroke, not a rectangle

#### Scenario: Switched on
- **WHEN** the user clicks the switch
- **THEN** it looks pressed and the pen stays the active tool

#### Scenario: Kept for the next visit
- **WHEN** the user switches live recognition on and reloads the page
- **THEN** the switch looks pressed

#### Scenario: One switch in two places
- **WHEN** the pen is active and the user clicks the switch in the pen's tool option bar
- **THEN** the switch looks pressed in the bar and at the end of the toolbar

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

### Requirement: Arrows from two strokes
While live recognition is on, a short stroke shaped like an arrow head and drawn as the user's
next stroke after a recognised line, with its point at one end of that line, SHALL turn the
line into an arrow pointing at that end; the head stroke SHALL disappear. A head drawn after
any other change of the user's, or away from the line's ends, SHALL be treated as a stroke of
its own.

#### Scenario: Head drawn second
- **WHEN** live recognition is on, the user draws a line that is recognised, then draws a head at its right end
- **THEN** the board holds one arrow pointing right, and no stroke

#### Scenario: Head at the start
- **WHEN** the head is drawn at the end where the line began
- **THEN** the arrow points at that end

#### Scenario: Something else in between
- **WHEN** the user draws a recognised line, then a rectangle with the shape tool, then a head at the line's end
- **THEN** the line stays a line and the head stays a stroke

### Requirement: Recognised lines stick
The ends of a recognised line or arrow SHALL stick to the objects they are on, as the ends of a
line drawn with the line tool do, and SHALL go onto connection points close by (see "Ends snap to connection points" in
`connectors`), live and with Tidy up, whatever keys are held. Where both would go onto one point, they SHALL stay where they were drawn. A head SHALL be
taken for the line's also when it is drawn where the line ended before that.

#### Scenario: Arrow between two notes
- **WHEN** live recognition is on and the user draws an arrow with the pen from one note to another
- **THEN** the arrow's ends stick to both notes, and moving a note moves the end on it

#### Scenario: Stop short of a box
- **WHEN** live recognition is on and the user draws a line with the pen that starts 8 pixels from a connection point of one rectangle and ends 8 pixels from one of another
- **THEN** the line runs from point to point, and both ends stick

#### Scenario: Tidy up a line to a box
- **WHEN** live recognition is off, and the user draws a line with the pen that ends 8 pixels from a connection point of a rectangle, selects it and clicks Tidy up
- **THEN** the line ends at that point and sticks to the rectangle

### Requirement: Undo a recognition
A recognition SHALL be a step of its own in the user's undo history, after the step that added
the stroke. Undoing it SHALL give back the stroke as it was drawn; undoing again SHALL remove
the stroke. Undoing an arrow made from two strokes SHALL give back the line and the head
stroke.

#### Scenario: Keep the stroke after all
- **WHEN** live recognition turns the user's box into a rectangle and the user presses Ctrl+Z
- **THEN** the board shows the stroke as drawn, and a second Ctrl+Z removes it

#### Scenario: Undo a two-stroke arrow
- **WHEN** a head turned a recognised line into an arrow and the user presses Ctrl+Z
- **THEN** the board shows the line and the head stroke

### Requirement: Tidy up a selection
"Tidy up" SHALL turn every pen stroke of the selection that looks like a line, arrow, line with
corners, rectangle or ellipse into that shape, by the same rules as live recognition, and SHALL
turn a line and a head stroke of the selection whose point is at one of the line's ends into an
arrow. It SHALL work whether live recognition is on or off.

#### Scenario: Tidy up a sketch
- **WHEN** live recognition is off, the user has drawn a box, a circle and a word with the pen, selects all and clicks Tidy up
- **THEN** the box is a rectangle, the circle an ellipse, the word stays strokes, and all of them are selected

### Requirement: What tidy up leaves
Tidying up SHALL leave the selection's other objects unchanged, be one step in the undo
history, and leave the new shapes and the unchanged objects selected. When nothing in the
selection looks like a shape, the board SHALL stay unchanged and malzeit SHALL say that it
found no shape.

#### Scenario: Undo a tidy up
- **WHEN** the user tidies up a selection and presses Ctrl+Z
- **THEN** every stroke is back as drawn

#### Scenario: Nothing to tidy
- **WHEN** the user selects only a written word and clicks Tidy up
- **THEN** the board does not change and malzeit says that it found no shape

### Requirement: Recognition in a room
In a room, a recognition SHALL reach the others like any change of the user's: they see the
stroke while it is drawn and then the shape. It SHALL be undone only through the undo history
of the person who drew the stroke.

#### Scenario: A colleague's box
- **WHEN** Anna has live recognition on and draws a rough box in a room
- **THEN** Stefan sees the stroke grow and then a rectangle in its place, and Stefan's Ctrl+Z does not bring the stroke back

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
