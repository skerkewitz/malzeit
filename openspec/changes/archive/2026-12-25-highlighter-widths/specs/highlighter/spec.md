## ADDED Requirements

### Requirement: Widths for marks
For the highlighter and for selected marks the width control SHALL have the stops 16, 20, 24, 30, 45, 60, 80 and 120 canvas units, and
take any width from 0.5 to 200. As soon as anything else is selected with the marks, it SHALL have the stops and limits of other lines (see
"Line widths" in `drawing-style`). A mark that is scaled SHALL stop at 0.5 and 200. A mark on the board or in a file SHALL keep a width that
is no stop.

#### Scenario: A stop for large text
- **WHEN** the highlighter is active and the user clicks the last stop of the width in the tool option bar and draws a mark
- **THEN** the mark is 120 units wide

#### Scenario: Type a width for a mark
- **WHEN** a mark is selected and the user types 180 as its width, then 300
- **THEN** the mark is 180 wide, then 200

#### Scenario: A mark and a line together
- **WHEN** a mark 60 wide and a pen stroke are selected and the user types 80 as their width
- **THEN** the track has the ten stops from 1 to 24, and both are 50 wide

#### Scenario: Scale a mark
- **WHEN** a mark 60 wide and a line 20 wide are selected and scaled to 400%
- **THEN** the mark is 200 wide and the line 50

#### Scenario: A thin mark from before
- **WHEN** the user opens a file with a mark 3 wide and selects the mark
- **THEN** it is still 3 wide, the field says 3, and the knob is at the first stop

## MODIFIED Requirements

### Requirement: Colours for marks
The highlighter SHALL offer six colours: yellow `#ffeb3b`, green `#a9e34b`, blue `#74c0fc`, purple `#b197fc`, pink `#faa2c1`
and orange `#ffc078`, and all others behind a button, whose palette SHALL begin with the six. When the page loads it SHALL
be yellow and 30 canvas units wide, as high as a line of text in the usual size.

#### Scenario: Yellow and broad at first
- **WHEN** the page has loaded and the user draws with the highlighter
- **THEN** the mark is yellow and 30 units wide
