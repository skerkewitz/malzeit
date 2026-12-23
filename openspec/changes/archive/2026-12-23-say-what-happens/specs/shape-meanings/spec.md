## ADDED Requirements

### Requirement: Say that other corners take the meaning away
While a rectangle with a meaning is selected, the tooltips of the corners in the quick bar and of the radius
fields in the inspector SHALL say that other corners take the meaning away.

#### Scenario: The corners of a step
- **WHEN** a step is selected and the pointer rests on Corners in its quick bar, and then the same for a plain rectangle
- **THEN** the first tooltip says that other corners take the meaning away, and the second does not
