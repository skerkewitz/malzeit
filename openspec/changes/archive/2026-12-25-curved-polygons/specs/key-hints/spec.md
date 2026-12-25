# Delta: key-hints

## ADDED Requirements

### Requirement: Alt while a polygon is drawn
While a polygon is being drawn and another corner can be set, the hint bar SHALL name Alt for a smooth corner, highlighted while it is held.

#### Scenario: Hold Alt for a smooth corner
- **WHEN** the user has set two corners of a polygon and holds Alt
- **THEN** the hint bar names Alt for a smooth corner and highlights it, and the outline shown curves through the corner at the pointer
