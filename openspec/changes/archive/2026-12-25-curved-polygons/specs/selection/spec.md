# Delta: selection

## MODIFIED Requirements

### Requirement: How a polygon shows
A single selected polygon SHALL show, besides its frame, a handle on each of its corners and a smaller one in the middle
of each side, which look like those of a connector's control points and segments, but for a smooth corner (see "What a corner's handle says" and "Shape a polygon by its corners" in
`move-and-resize`). With other objects in the selection it SHALL show only the frames.

#### Scenario: A polygon selected
- **WHEN** a polygon that is a rectangle is selected on its own
- **THEN** a handle is on each of its corners and in the middle of each side, and the four handles of the frame are clear of them

## ADDED Requirements

### Requirement: What a corner's handle says
The handle of a sharp corner SHALL be a diamond, and that of a smooth one a circle of the same size. With the pointer resting on it a tooltip
SHALL say which of the two the corner is, that Alt+click switches it, and, while it can be removed, that a double-click does so.

#### Scenario: Rest on a corner
- **WHEN** the pointer rests on a corner of a selected polygon with four corners, and the user then clicks it with Alt held and rests there again
- **THEN** the tooltip says "Sharp corner" and names Alt+click and the double-click, and afterwards it says "Smooth corner"
