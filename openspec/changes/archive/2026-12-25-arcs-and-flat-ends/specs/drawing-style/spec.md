## ADDED Requirements

### Requirement: Flat ends
Arcs and connectors SHALL be able to end flat instead of round, both ends alike. It SHALL show at the ends of an arc without a fill and at
the ends of a connector without a head, and on their dashes. Dots SHALL stay round, and heads SHALL look as before. Round SHALL be the
default. What was picked last SHALL go to new arcs and connectors. Pen strokes SHALL stay round.

#### Scenario: A scale with flat ends
- **WHEN** a wide line is selected and the user picks Flat
- **THEN** the line stops at its end points instead of half its width behind them

#### Scenario: Flat dashes
- **WHEN** a dashed line with flat ends is made dotted
- **THEN** its dashes were flat, and its dots are round

#### Scenario: The next line ends flat too
- **WHEN** the user picks Flat for an arc and draws a line
- **THEN** the line has flat ends

### Requirement: No None for an open arc
None as an outline SHALL NOT be offered for an arc without a fill, also when it has a text. An arc that has None and loses its fill SHALL have a solid
outline.

#### Scenario: A gauge with its value
- **WHEN** an arc without a fill and with the text "42 %" is selected
- **THEN** None is not offered, and with a fill it is
