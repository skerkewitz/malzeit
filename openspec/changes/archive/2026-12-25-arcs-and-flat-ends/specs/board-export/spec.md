## ADDED Requirements

### Requirement: Arcs and flat ends in an export
A PNG and an SVG SHALL show arcs and flat ends as the board does, and their area SHALL hold all that is drawn of an arc.

#### Scenario: A gauge in an SVG
- **WHEN** the user exports an arc without a fill and with flat ends as SVG
- **THEN** it holds an open line without a fill and with flat ends
