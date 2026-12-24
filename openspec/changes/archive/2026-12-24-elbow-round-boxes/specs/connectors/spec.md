## ADDED Requirements

### Requirement: An elbow goes round its objects
The plain way of an elbow has one turn, or one middle segment halfway between where it leaves its ends. Where that runs, from
outline to outline, through an object an end sticks to, the elbow SHALL run round both boxes instead, with as few turns as
possible and, among those, the shorter way. The way SHALL follow from the board's content alone, so that everyone in a room sees the same. It SHALL NOT
go round other objects. Its segments SHALL be moved as those of any elbow.

#### Scenario: The second box below the first
- **WHEN** an elbow runs from the right side of a rectangle to the left side of another, and the user moves the second rectangle to 50 pixels below the first
- **THEN** the elbow leaves the first to the right, runs down, back between the two and down again, and reaches the second from the left, and crosses neither

#### Scenario: Move a segment of the way round
- **WHEN** an elbow goes round its two rectangles in five segments, and the user drags the one that runs between them 8 pixels down
- **THEN** that segment is 8 pixels lower, the other segments stay in line with it, and both ends still stick

#### Scenario: The way round in an export
- **WHEN** the user exports an elbow that goes round its two rectangles as an SVG and as a PNG
- **THEN** both show it on the way the board shows

### Requirement: Room beside the boxes
An elbow that goes round its objects SHALL keep 24 canvas units from each box, more only where a wide head needs it. Where the
boxes are closer than 48, it SHALL keep an equal share of the room between them, at least 12.

#### Scenario: Close boxes
- **WHEN** two rectangles lie 30 pixels apart side by side, and an elbow runs from the lower side of the left one to the upper side of the right one
- **THEN** it runs up between the two, 15 pixels from each

### Requirement: Where an elbow keeps its plain way
An elbow SHALL keep its plain way exactly where that runs through neither object, and also where there is no room to go round:
the boxes overlap, an end lies in the other box, or the boxes are less than 24 canvas units apart and the way needs the room between them.
An elbow whose segments the user moved SHALL keep the shape it was given, also through a box. A frame, and an object
the elbow stays inside, SHALL NOT count as in the way.

#### Scenario: Boxes that overlap
- **WHEN** an elbow runs round two rectangles, and the user moves one so that it covers part of the other
- **THEN** the elbow has at most three segments again

#### Scenario: A shaped elbow stays
- **WHEN** the user has moved the middle segment of an elbow between two rectangles, and moves the second rectangle below the first
- **THEN** the elbow still has one middle segment, as far off the middle as before

## MODIFIED Requirements

### Requirement: Connector routes
A connector SHALL run straight, as an elbow or as a curve. A straight connector SHALL run from
its start through each control point to its end with sharp corners at the points, a curve as
one smooth line through them all, straight when it has none. An elbow SHALL be made of
horizontal and vertical segments. From a stuck end it leaves the object's box outwards, on the side
nearest that end, from a free one along the larger distance to the other end, and it goes round
the boxes it connects.

#### Scenario: Elbow between two boxes
- **WHEN** an elbow connector runs from the right side of a rectangle to the left side of a rectangle that is lower and further right
- **THEN** it leaves the first rectangle to the right, turns down, turns right again and reaches the second rectangle from the left, all in horizontal and vertical segments

#### Scenario: A new curve
- **WHEN** the user picks curved for new connectors and draws one 300 pixels long
- **THEN** the connector is drawn as an arc, not a straight line

#### Scenario: Around a box
- **WHEN** a straight arrow runs through two control points, one above its start and one above its end
- **THEN** it is drawn as three straight segments, up, across and down, with sharp corners at the points
