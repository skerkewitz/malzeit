## ADDED Requirements

### Requirement: Gradient in a style
A copied style SHALL hold the gradient of a shape, or that its fill is plain, as a part of its own beside the fill. A gradient SHALL NOT be pasted onto a shape
that has no fill then.

#### Scenario: A gradient in a style
- **WHEN** the user copies the style of a shape with a gradient and pastes it onto a white shape
- **THEN** the white shape has the same fill and gradient
