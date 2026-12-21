## MODIFIED Requirements

### Requirement: Control points follow their ends
Each control point SHALL keep its place relative to the connector's ends, so that a connector
keeps its shape when its ends move, also when they follow the objects they stick to: when one
end moves, a point moves by a share of that end's movement, the larger the nearer the point lies
to that end along the connector.

#### Scenario: Move a box with a curve to it
- **WHEN** a curved connector runs between two rectangles and the user moves one rectangle 200 pixels down
- **THEN** the connector still runs between both rectangles as a curve

#### Scenario: Only the near part bends
- **WHEN** a straight connector runs from rectangle A to rectangle B through three control points spread evenly along it, and the user moves rectangle B 200 pixels down
- **THEN** the point nearest A moves 50 pixels down, the middle point 100 pixels and the point nearest B 150 pixels, and the end stuck to A stays where it was

#### Scenario: Move the whole connector
- **WHEN** a free connector with two control points is moved 100 pixels to the right
- **THEN** both control points are 100 pixels further right as well

### Requirement: Control points and the route
Changing a connector between straight and curve SHALL keep its control points. An elbow SHALL
have no control points: a connector changed to an elbow SHALL drop them, and one changed from an
elbow SHALL drop the places of its segments. A connector changed to
a curve without control points SHALL get one, off the middle of the straight line by a fifth of
its length.

#### Scenario: Sharp to smooth
- **WHEN** a straight connector with two control points is changed to curved
- **THEN** it is drawn as a smooth line through the same two points, and changing it back to straight draws the sharp corners again

#### Scenario: To an elbow and back
- **WHEN** a straight connector with two control points is changed to an elbow and then back to straight
- **THEN** it runs straight from end to end without control points

## ADDED Requirements

### Requirement: An elbow keeps its segments
The segments of an elbow the user moved SHALL keep their places relative to its ends, each
following an end more the nearer it is to it, and SHALL stay horizontal and vertical when the ends
move. An end stuck to another side of its object SHALL leave by that side. An elbow with more
than three segments SHALL keep them clear of the objects its ends stick to, where it leaves them.

#### Scenario: Move a box with a detour to it
- **WHEN** an elbow runs in five segments round a box between two rectangles, and the user moves the second rectangle 100 pixels down and 60 to the right
- **THEN** the elbow still has five segments, all horizontal or vertical, and its end sticks to the second rectangle
