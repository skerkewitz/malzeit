## MODIFIED Requirements

### Requirement: How a connector's texts look
A connector's texts SHALL be drawn in its colour, centred, in one size for all three, from 4 to
400 board units, chosen as `drawing-style` says. New connectors SHALL have 16, or the size
picked last for a connector. Lines SHALL wrap at spaces at a width of 12.5 times the size, and a word longer than that SHALL be broken.

#### Scenario: Colour and size of a connector's text
- **WHEN** an arrow with the text "reads" is selected and the user picks blue and the text size 36
- **THEN** "reads" is blue and 36 units high

#### Scenario: A long text on a line
- **WHEN** the user writes a sentence of twenty words on an arrow
- **THEN** the text wraps onto several lines, none wider than 200 units
