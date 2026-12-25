## MODIFIED Requirements

### Requirement: Line widths
The inspector, the quick bar and the tool option bars of the pen and the highlighter SHALL offer the width where they show line colours for more than texts:
ten stops, 1, 1.5, 2, 3, 4, 6, 8, 12, 16 and 24 canvas units, and any width from 0.5 to 50 in steps
of 0.1 (see "The width control"). 3 SHALL be the width when the page loads, for the highlighter 24. Texts, notes, diagrams
and images have no width.

#### Scenario: Pick a width
- **WHEN** the line tool is active, the user picks 6 in the inspector and draws a line
- **THEN** the line is 6 canvas units wide

#### Scenario: A width from the pen's tool option bar
- **WHEN** the pen is active, the user types 1.5 into the width of the tool option bar and draws a stroke
- **THEN** the stroke is 1.5 canvas units wide, and the inspector shows 1.5

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool and the highlighter, and the selected fill and outline style to every shape drawn after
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

### Requirement: What goes by another object
A connector drawn from a connect dot and what is added at its end SHALL look as `connect-from-dots` says, recognized shapes as
`shape-recognition` says, and strokes of the highlighter as `highlighter` says, whatever was picked last.

#### Scenario: An arrow from a connect dot after a pick
- **WHEN** the last arrow drawn is black, and the user picks red for a rectangle and drags an arrow from its right connect dot
- **THEN** the new arrow is black, and an arrow drawn with the connector tool afterwards is red
