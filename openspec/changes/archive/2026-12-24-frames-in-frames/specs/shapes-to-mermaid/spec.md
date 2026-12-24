## MODIFIED Requirements

### Requirement: Boxes, arrows and subgraphs
Shapes SHALL become boxes of the same or the nearest shape, and so SHALL sticky notes with a converted connector.
A connector stuck to two of the boxes or frames SHALL become an arrow with its text, with the nearest head, dotted
when dashed or dotted, and thick when about twice as wide as most lines of the selection. Its only head SHALL be at the end it points to. A
frame SHALL become a subgraph, a frame in it a subgraph in that one; an empty one only when an arrow is at it.

#### Scenario: A frame becomes a subgraph
- **WHEN** a frame "Shop" with two boxes and an arrow from a box outside to the frame are converted
- **THEN** the diagram has a subgraph "Shop" with both boxes, and the arrow points at the subgraph

#### Scenario: A sticky note at an arrow
- **WHEN** a box with an arrow to a yellow note is converted, together with a second note
- **THEN** the diagram has the box, the arrow and a yellow box with the first note's text, and not the second note

#### Scenario: Shapes and heads Mermaid lacks
- **WHEN** a cloud with an arrow with a hollow diamond to a rectangle is converted
- **THEN** the diagram has an ellipse, and an arrow with a circle to a box

#### Scenario: A frame in a frame becomes a subgraph in a subgraph
- **WHEN** a frame "Shop" with a box and a frame "Till", which holds another box, is converted
- **THEN** the diagram has the subgraph "Till" inside the subgraph "Shop", each with its box
