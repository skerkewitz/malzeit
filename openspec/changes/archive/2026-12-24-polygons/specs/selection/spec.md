## ADDED Requirements

### Requirement: How a polygon shows
A single selected polygon SHALL show, besides its frame, a handle on each of its corners and a smaller one in the middle
of each side, which look like those of a connector's control points and segments (see "Shape a polygon by its corners" in
`move-and-resize`). With other objects in the selection it SHALL show only the frames.

#### Scenario: A polygon selected
- **WHEN** a polygon that is a rectangle is selected on its own
- **THEN** a handle is on each of its corners and in the middle of each side, and the four handles of the frame are clear of them
