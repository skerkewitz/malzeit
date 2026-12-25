## ADDED Requirements

### Requirement: Gradients in an export
A PNG and an SVG SHALL show gradients as the board does, with the opacity of their colours.

#### Scenario: Gradients in an SVG
- **WHEN** the user exports a shape with a gradient to a see-through colour as SVG
- **THEN** it holds a gradient with both colours, the second with its opacity
