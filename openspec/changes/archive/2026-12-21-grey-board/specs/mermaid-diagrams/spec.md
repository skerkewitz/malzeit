# mermaid-diagrams Specification

## MODIFIED Requirements

### Requirement: The look of diagrams
Diagrams SHALL be drawn with malzeit's black for lines and text, white fills, and the board's
font, so that they sit with the drawn shapes and notes on the board. Parts that a diagram tells
apart by colour, such as sections of a mind map, slices of a pie chart or series of a chart,
SHALL be in greys. Sankey, architecture and C4 diagrams MAY keep Mermaid's own colours.

#### Scenario: A flowchart box
- **WHEN** the board shows a flowchart with the box "Start"
- **THEN** the box has a dark outline, a white inside and dark text in the board's font
