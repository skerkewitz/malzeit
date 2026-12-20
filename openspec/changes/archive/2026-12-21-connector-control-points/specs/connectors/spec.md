## RENAMED Requirements

- FROM: `### Requirement: A bend follows its ends`
- TO: `### Requirement: Control points follow their ends`

## MODIFIED Requirements

### Requirement: Unstick
An end SHALL stop sticking when it is dragged by its handle off any object, when its connector
is moved with other objects but without the one it sticks to, and when that object is removed.
An end dragged onto another object SHALL stick to it. A connector moved with the objects it
sticks to SHALL stay stuck, and so SHALL one dragged on its own (see "Reshape a stuck connector
by dragging it" in `move-and-resize`).

#### Scenario: Move the arrow alone
- **WHEN** an arrow is stuck to two rectangles and the user selects only the arrow and drags its middle 60 pixels up
- **THEN** both ends still stick to their rectangles, and the arrow runs through a new control point 60 pixels above where it was grabbed

#### Scenario: Drag a free arrow
- **WHEN** an arrow with no stuck end is selected and the user drags it 100 pixels to the right
- **THEN** the whole arrow is 100 pixels further right

#### Scenario: Move the arrow with another object
- **WHEN** an arrow is stuck to two rectangles, and the user selects the arrow and a note and moves them
- **THEN** the arrow moves with the note and neither of its ends sticks any more

#### Scenario: Delete a connected rectangle
- **WHEN** an arrow is stuck to a rectangle and the user deletes the rectangle
- **THEN** the arrow stays where it was, and its end no longer sticks

#### Scenario: Move everything
- **WHEN** an arrow and both rectangles it sticks to are selected and moved
- **THEN** the arrow still sticks to both

### Requirement: Connector routes
A connector SHALL run straight, as an elbow or as a curve. A straight connector SHALL run from
its start through each control point to its end with sharp corners at the points, a curve as
one smooth line through them all, straight when it has none. An elbow SHALL be made of
horizontal and vertical segments: from a stuck end it leaves the object's box on the side
nearest the place it sticks to, from a free end along the larger distance to the other end.

#### Scenario: Elbow between two boxes
- **WHEN** an elbow connector runs from the right side of a rectangle to the left side of a rectangle that is lower and further right
- **THEN** it leaves the first rectangle to the right, turns down, turns right again and reaches the second rectangle from the left, all in horizontal and vertical segments

#### Scenario: A new curve
- **WHEN** the user picks curved for new connectors and draws one 300 pixels long
- **THEN** the connector is drawn as an arc, not a straight line

#### Scenario: Around a box
- **WHEN** a straight arrow runs through two control points, one above its start and one above its end
- **THEN** it is drawn as three straight segments, up, across and down, with sharp corners at the points

### Requirement: Control points follow their ends
Each control point SHALL keep its place relative to the connector's ends, so that a connector
keeps its shape when its ends move, also when they follow the objects they stick to: when one
end moves, a point moves by a share of that end's movement, the larger the nearer the point lies
to that end along the connector. Where an elbow's middle segment lies from the middle between
its ends SHALL be kept as one distance per connector, as before.

#### Scenario: Move a box with a curve to it
- **WHEN** a curved connector runs between two rectangles and the user moves one rectangle 200 pixels down
- **THEN** the connector still runs between both rectangles as a curve

#### Scenario: Only the near part bends
- **WHEN** a straight connector runs from rectangle A to rectangle B through three control points spread evenly along it, and the user moves rectangle B 200 pixels down
- **THEN** the point nearest A moves 50 pixels down, the middle point 100 pixels and the point nearest B 150 pixels, and the end stuck to A stays where it was

#### Scenario: Move the whole connector
- **WHEN** a free connector with two control points is moved 100 pixels to the right
- **THEN** both control points are 100 pixels further right as well

## ADDED Requirements

### Requirement: Control points and the route
Changing a connector between straight and curve SHALL keep its control points. An elbow SHALL
have no control points: a connector changed to an elbow SHALL drop them. A connector changed to
a curve without control points SHALL get one, off the middle of the straight line by a fifth of
its length.

#### Scenario: Sharp to smooth
- **WHEN** a straight connector with two control points is changed to curved
- **THEN** it is drawn as a smooth line through the same two points, and changing it back to straight draws the sharp corners again

#### Scenario: To an elbow and back
- **WHEN** a straight connector with two control points is changed to an elbow and then back to straight
- **THEN** it runs straight from end to end without control points
