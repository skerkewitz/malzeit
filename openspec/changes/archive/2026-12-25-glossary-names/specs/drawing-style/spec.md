# Spec Delta

## MODIFIED Requirements

### Requirement: Six colours
The inspector and the pen's tool option bar SHALL offer six colours side by side: black `#1e1e1e`, red `#e03131`, blue
`#1971c2`, green `#2f9e44`, orange `#f08c00` and grey `#868e96`, where they show line colours (see `inspector` and
"The tool option bar" in `tool-selection`), and all others behind a button (see "The palette").
Notes have their own (see `sticky-notes`). The selected colour SHALL look selected in each. Black SHALL be selected
when the page loads.

#### Scenario: Pick a colour
- **WHEN** the pen is active and the user clicks the red colour in the inspector
- **THEN** red is the selected colour, and the next object is drawn in red

#### Scenario: Only notes selected
- **WHEN** the Select tool is active and two notes are selected
- **THEN** the inspector and the quick bar show the note colours

#### Scenario: A colour from the pen's tool option bar
- **WHEN** the pen is active and the user clicks blue in the tool option bar
- **THEN** blue looks selected in the bar and in the inspector, and the next stroke is blue

### Requirement: Line widths
The inspector, the quick bar and the pen's tool option bar SHALL offer the width where they show line colours for more than texts:
ten stops, 1, 1.5, 2, 3, 4, 6, 8, 12, 16 and 24 canvas units, and any width from 0.5 to 50 in steps
of 0.1 (see "The width control"). 3 SHALL be the width when the page loads. Texts, notes, diagrams
and images have no width.

#### Scenario: Pick a width
- **WHEN** the line tool is active, the user picks 6 in the inspector and draws a line
- **THEN** the line is 6 canvas units wide

#### Scenario: A width from the pen's tool option bar
- **WHEN** the pen is active, the user types 1.5 into the width of the tool option bar and draws a stroke
- **THEN** the stroke is 1.5 canvas units wide, and the inspector shows 1.5

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool, and the selected fill and outline style to every shape drawn after
they were chosen. They SHALL NOT change objects already on the board, except selected ones (see
"Style applies to the selection"), and SHALL stay selected when the user switches tools, also
through the note tool and back.

#### Scenario: Change colour after drawing
- **WHEN** the tool selection lock is on (`tool-selection`), the user draws a rectangle in black and then picks blue
- **THEN** the rectangle stays black, and the next object is blue

#### Scenario: Switch tools
- **WHEN** the user picks green with the pen and then switches to the shape tool with the ellipse
- **THEN** green is still selected and the ellipse is drawn in green

#### Scenario: Fill stays for the next shape
- **WHEN** the user picks light green, draws a diamond, presses `P`, then `O`, and draws an ellipse
- **THEN** both shapes are filled light green

### Requirement: The loupe
The colour picker SHALL have a loupe that takes a colour from the board as it is seen, pictures and see-through
objects included, but not the selection border and handles. Over the board it SHALL show the pixels around the
pointer enlarged and the hex value of the middle one; a click SHALL take that colour into the picker, which keeps its
opacity and stays open. Over a control it SHALL show nothing, and a click SHALL only end it. The wheel SHALL still
move and zoom the board.

#### Scenario: A colour from a picture
- **WHEN** a picture on the board is `#336699` at one place, and the user opens the picker for a rectangle's fill, picks the loupe and clicks that place
- **THEN** the picker shows `#336699`, and the rectangle has that fill once the picker is closed

#### Scenario: The glass shows the value
- **WHEN** the loupe is on and the pointer is over a note in `#ffec99`
- **THEN** the glass beside the pointer shows `#ffec99`

#### Scenario: The opacity stays
- **WHEN** the picker shows a colour with an opacity of 50 percent and the user takes `#ffec99` from a note
- **THEN** the picker shows `#ffec99` with an opacity of 50 percent

#### Scenario: Leave the loupe
- **WHEN** the loupe is on and the user presses Escape
- **THEN** the loupe is gone, and the picker is still open with the colour it had

### Requirement: What goes by another object
A connector drawn from a connect dot and what is added at its end SHALL look as `connect-from-dots` says, and recognized shapes as
`shape-recognition` says, whatever was picked last.

#### Scenario: An arrow from a connect dot after a pick
- **WHEN** the last arrow drawn is black, and the user picks red for a rectangle and drags an arrow from its right connect dot
- **THEN** the new arrow is black, and an arrow drawn with the connector tool afterwards is red
