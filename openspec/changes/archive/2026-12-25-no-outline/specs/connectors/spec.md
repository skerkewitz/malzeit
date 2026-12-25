## ADDED Requirements

### Requirement: Ends at shapes without an outline
Ends SHALL stick to a shape without an outline as to any other: inside its form or within 6 screen pixels of its edge, with
a fill or without, and with the same connection points and centre. They SHALL be drawn up to the edge of the form, with no
gap for a line that is not there, and SHALL move up to it, or back, when the outline goes or comes back.

#### Scenario: An arrow to a filled area
- **WHEN** an arrow ends at a filled rectangle with an outline 12 wide, and the user picks None for the rectangle
- **THEN** the tip of the arrow's head touches the edge of the fill

#### Scenario: An arrow to a shape that is only a text
- **WHEN** the user draws an arrow to a place inside a rectangle without fill and outline, away from its text
- **THEN** the arrow sticks to the rectangle and ends at the edge of its form
