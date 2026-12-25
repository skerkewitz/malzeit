## MODIFIED Requirements

### Requirement: Limits while scaling
A line width, text size, corner radius or grid that reaches the smallest or largest value it can have SHALL stop there while the rest goes on. Within one drag
the values SHALL follow from those at its start, so scaling down and up again in two steps can leave other values.
The space between the edge of a note and its text SHALL stay; that of a shape follows from its new size (see "Space around the text of a small shape" in
`shape-text`).

#### Scenario: A thin line stays at its limit
- **WHEN** a rectangle with a line width of 1 is dragged with Alt to a quarter of its size and, in the same drag, back to its full size
- **THEN** its line width is 0.5 at the quarter and 1 again at the end
