## ADDED Requirements

### Requirement: A drag on a text at an end
A drag that starts on a text at the start or end of a connector SHALL neither move that text along the line nor bend
the connector. When no end of the connector sticks, it SHALL move the connector as a whole. When one does, it SHALL
change nothing, and the pointer over the text SHALL be the plain arrow while the connector is selected alone. A handle
in reach goes first (see `move-and-resize`).

#### Scenario: Drag a text at an end
- **WHEN** an arrow between two rectangles carries "one" at its start, and the user selects the arrow and drags "one" 80 pixels up
- **THEN** the arrow runs as before, without a control point, "one" is where it was, and the pointer over "one" was the plain arrow

#### Scenario: Drag a text at an end of a free arrow
- **WHEN** an arrow whose ends stick to nothing carries "one" at its start, and the user drags "one" 90 pixels down
- **THEN** the whole arrow is 90 pixels lower

## MODIFIED Requirements

### Requirement: Texts at the ends stand beside the line
The text at an end SHALL stand beside the line near that end, without a gap in the line, clear of the
arrow head and of the object the end sticks to (of its outline only, where the end is drawn at its place inside), above a horizontal line and to the right of a
vertical one where there is room.

#### Scenario: Clear of the box and the head
- **WHEN** an arrow between two rectangles carries "1" at its start and "n" at its end
- **THEN** "1" and "n" stand above the line, outside both rectangles, and "n" does not touch the head

#### Scenario: Beside an end inside an object
- **WHEN** an arrow is drawn to its place well inside a large rectangle and carries "here" at its end
- **THEN** "here" stands beside the line near the head, inside the rectangle

### Requirement: Links and boxes in a connector's texts
A link in a connector's text SHALL open as any other (see "Opening a link" in `formatted-text`).
A checklist's box in each of a connector's three texts SHALL be ticked and unticked as in a note, and the pointer
SHALL show the same on it (see "Ticking a box" in `formatted-text`). A tick SHALL change only the text it is in.

#### Scenario: A link on an arrow
- **WHEN** an arrow shows "plan" from "[plan](https://example.com/plan)" on its line, Select is active and the user Ctrl+clicks "plan"
- **THEN** a new tab opens with that address

#### Scenario: A box on an arrow
- **WHEN** an arrow's text is "- [ ] slides" and the user Ctrl+clicks the box
- **THEN** the box is ticked, the arrow's text holds "- [x] slides", and the selection does not change

#### Scenario: A box on a locked arrow
- **WHEN** an arrow with the text "- [ ] slides" is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty
