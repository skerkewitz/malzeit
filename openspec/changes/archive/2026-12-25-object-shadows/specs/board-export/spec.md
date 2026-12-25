## ADDED Requirements

### Requirement: Shadows in an export
A PNG and an SVG SHALL show shadows as the board does, and the exported area SHALL hold them.

#### Scenario: Shadows in an SVG
- **WHEN** the user exports a shape with a shadow far below it as SVG
- **THEN** the picture reaches as far down as the shadow, and shows it there
