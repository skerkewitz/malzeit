## ADDED Requirements

### Requirement: Corners in a file
A file SHALL hold the corner radius of each rectangle that has one: one number for all corners, or
four, top left first and clockwise, when they differ.

#### Scenario: Corners come back
- **WHEN** the user saves a board with a rectangle whose top right corner has a radius of 30 and the others none, and opens the file again
- **THEN** the rectangle has the same corners

### Requirement: Rounded boxes of older malzeit
A rounded box saved before format version 13 SHALL open as a rectangle with the radius it was
drawn with: a sixth of its shorter side, 24 at most, on all corners. It SHALL look as it did, and
its radius SHALL stay when it is resized. The same SHALL hold for a rounded box on the clipboard,
kept in the browser, or sent to a room by an older malzeit.

#### Scenario: An old rounded box
- **WHEN** the user opens a file saved by malzeit 0.6.0 with a rounded box 160 wide and 100 high
- **THEN** it is a rectangle with a radius of 16.67 on all corners, drawn as before, and the inspector shows it as a rounded box
