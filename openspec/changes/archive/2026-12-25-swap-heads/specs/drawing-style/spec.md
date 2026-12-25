## ADDED Requirements

### Requirement: Swap heads
Swap heads SHALL give the start of each connector it is used on the head of its end, and the end that of its start,
as one change for all of them. The ends and what they stick to, the route with its control points and pulled segments,
the line style and the texts SHALL stay. The style of new connectors SHALL stay as well. Locked connectors SHALL stay as they
are (see `arranging`).

#### Scenario: An arrow points the other way
- **WHEN** a dashed curved arrow with a text at its start sticks to a rectangle with its end, and the user swaps its heads
- **THEN** its open arrow is at its start and its end has no head, and its ends, curve, dashes and text are as before

#### Scenario: The next arrow
- **WHEN** the user swaps the heads of an arrow and then draws a connector with the connector tool, without choosing Line or Arrow again
- **THEN** the new connector has no head at its start and an open arrow at its end
