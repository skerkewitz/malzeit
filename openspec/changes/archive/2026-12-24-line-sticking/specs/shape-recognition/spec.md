## MODIFIED Requirements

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
