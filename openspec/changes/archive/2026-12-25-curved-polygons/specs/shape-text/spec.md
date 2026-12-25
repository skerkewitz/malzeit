# Delta: shape-text

## MODIFIED Requirements

### Requirement: Text in a polygon
The text of a polygon SHALL be laid out in the largest upright rectangle found inside its outline, also when the outline
has notches or curves. The same corners SHALL give the same rectangle in every browser. Where that rectangle is narrower or lower
than a tenth of the box, or too narrow for a few letters, the text SHALL have the whole box.

#### Scenario: Text in an L
- **WHEN** the user writes several words in a polygon in the form of an L with a wide foot
- **THEN** the text is in the foot and touches no side

#### Scenario: A polygon without room
- **WHEN** the user writes in a polygon that is a thin slanted strip
- **THEN** the text is in the middle of its box

#### Scenario: Text in a drop
- **WHEN** the user writes several words in a polygon whose lower corners are smooth, so that it is wider below than its corners
- **THEN** the text is inside the outline and touches no side
