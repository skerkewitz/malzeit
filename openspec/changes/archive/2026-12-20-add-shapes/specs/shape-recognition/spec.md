## MODIFIED Requirements

### Requirement: Strokes become shapes
While live recognition is on, a pen stroke SHALL be replaced by a line, arrow, rectangle or
ellipse when the user releases the button, if it looks like one. The shape SHALL take the
stroke's colour and width and its place in the drawing order; a rectangle or ellipse SHALL have
no fill and a solid outline. A stroke that looks like none of these, a stroke less than 24
screen pixels across, and a dot made by a click, SHALL stay as drawn. These values were settled
by drawing with a mouse.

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
