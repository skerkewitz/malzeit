## ADDED Requirements

### Requirement: Gradient as a fill
The fill of a shape of any kind SHALL be plain or a gradient from its colour to a second one: a linear one along a line, or a radial one from a
centre outwards. Before the first and after the second colour it SHALL go on in that colour. Both can be any colour with any opacity. The gradient
SHALL keep its place in the shape's box when the shape is resized, and turn with the shape.

#### Scenario: The gradient follows the box
- **WHEN** a rectangle with a gradient from top to bottom is made half as high
- **THEN** the gradient still goes from its top to its bottom

#### Scenario: A turned gradient
- **WHEN** a shape that is light at the top is turned by 90° clockwise
- **THEN** it is light on the right

### Requirement: How a gradient starts
A new linear gradient SHALL go from top to bottom, and a new radial one from the middle to the edges, to a clearly darker tone of the first
colour, or a lighter one where the first is nearly black. A shape without a fill SHALL get one with the gradient. From one kind to the other
both colours SHALL stay.

#### Scenario: From plain to linear
- **WHEN** a rectangle with a light blue fill is selected and the user picks Linear
- **THEN** it is light blue at the top and darker towards the bottom, and alike from left to right

#### Scenario: From the middle to the edges
- **WHEN** the user picks Radial for a shape with a linear gradient
- **THEN** the first colour is in the middle, the second at the edges, and both are those from before

### Requirement: Gradients of new shapes
New shapes SHALL take over the last picked fill together with its gradient.

#### Scenario: The next shape has the gradient
- **WHEN** the user picks a second colour for a selected shape with a gradient and draws another shape
- **THEN** the other one has the same fill and gradient
