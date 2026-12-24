## ADDED Requirements

### Requirement: Polygons in a converted flowchart
A polygon SHALL become a rectangle with its text and colours, since Mermaid has no shape with free corners.

#### Scenario: A polygon becomes a box
- **WHEN** a polygon "Yard" with an arrow to a diamond "Open?" is converted
- **THEN** the diagram has a rectangle "Yard" with an arrow to the diamond
