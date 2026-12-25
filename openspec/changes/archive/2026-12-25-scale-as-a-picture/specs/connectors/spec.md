## ADDED Requirements

### Requirement: Stuck ends while scaling
An end that sticks to an object SHALL stay stuck when its connector is scaled without that object.

#### Scenario: Scale an arrow with one of its objects
- **WHEN** an arrow sticks to two rectangles, and the user selects the arrow and one of them and scales them to 200%
- **THEN** the arrow still sticks to both, the other rectangle is where it was, and the arrow's line is twice as wide
