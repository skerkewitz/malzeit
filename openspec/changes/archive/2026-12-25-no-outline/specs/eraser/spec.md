## MODIFIED Requirements

### Requirement: Only the outline counts
Inside a shape with an outline and without a fill, away from its outline, the eraser SHALL NOT remove the shape, even
where the shape's text is drawn.

#### Scenario: Drag inside a rectangle
- **WHEN** the user drags the eraser inside a large rectangle without touching its outline
- **THEN** the rectangle stays

#### Scenario: Over a shape's text
- **WHEN** the user drags the eraser across the text "API" in a rectangle without a fill
- **THEN** the rectangle and its text stay

## ADDED Requirements

### Requirement: Erase a shape without an outline
Of a shape without an outline the eraser SHALL reach everything inside its form when it has a fill, and else the box around
its text.

#### Scenario: A shape that is only a text
- **WHEN** the user clicks with the eraser inside a rectangle without fill and outline, first beside its text and then on it
- **THEN** the rectangle stays at the first click and is removed at the second
