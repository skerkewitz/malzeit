## ADDED Requirements

### Requirement: How an arc shows
A single selected arc SHALL show, besides its frame, a handle at its start and one at its end, unless it is smaller than 24
screen pixels in a direction. Its frame SHALL be as far out as that of a polygon.

#### Scenario: An arc selected
- **WHEN** an arc is selected on its own
- **THEN** a handle is at each of its ends, clear of those of the frame, and with a second object selected there is none

### Requirement: Hits on an arc
A click and the eraser SHALL hit an arc at what is drawn of it: without a fill its line, with one its area, not the hole or
the part of the ellipse that is left out. A double-click anywhere inside the ellipse of a selected arc SHALL open its text. Selecting by a box SHALL go by the whole ellipse.

#### Scenario: Click beside the pie piece
- **WHEN** the user clicks inside the ellipse of a pie piece, in the part that is left out, and then on the piece
- **THEN** the first click selects nothing and the second selects it

#### Scenario: Click into a ring
- **WHEN** the user clicks into the hole of a filled ring that lies on a rectangle
- **THEN** the rectangle is selected
