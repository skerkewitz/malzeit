## ADDED Requirements

### Requirement: Ends at an arc
An end SHALL stick to an arc on or near what is drawn of it. It SHALL be drawn on that also when the arc gets other angles: at
the nearest place that is there, and back at its own when that is. An end at its exact place SHALL stay there. The centre SHALL
be offered only on an arc with a fill and without a hole.

#### Scenario: An arrow to a gauge
- **WHEN** an arrow ends at the right end of an arc, and the user turns that end to the top
- **THEN** the arrow still sticks and ends at the top, and when the arc is turned back it ends at the right again

### Requirement: Flat ends at an outline
A flat end that sticks to an outline that is slanted or round SHALL leave no gap between the line and the outline.

#### Scenario: A wide flat line at a diamond
- **WHEN** a line 16 wide with flat ends sticks to the slanted side of a diamond
- **THEN** both corners of its end touch the side
