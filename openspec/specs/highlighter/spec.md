# highlighter Specification

## Purpose

Marking a word in a note or a line in a screenshot during a call, as with a highlighter on paper: what is marked stays
readable.

## Requirements

### Requirement: Mark with the highlighter
Dragging with the highlighter SHALL draw a freehand stroke, a mark, smoothed as the pen's, and a click a dot. A mark SHALL be
selected, moved, resized, copied, restyled, erased and undone as a pen stroke is. The inspector's heading SHALL call it Highlighter stroke.

#### Scenario: Mark with the highlighter
- **WHEN** the user presses `H` and drags over a line of text
- **THEN** a broad mark lies over the text, and the highlighter is still active

#### Scenario: Like any other stroke
- **WHEN** the user moves a mark, duplicates it and drags the eraser over a mark
- **THEN** the mark moves, the copy is a mark of the same colour and width, and the erased one is gone

#### Scenario: Give up a mark
- **WHEN** the user draws a mark and presses Escape before letting go
- **THEN** the board is as before, and the highlighter is still active

### Requirement: Colours mix as ink
A mark SHALL multiply its colour with what lies below it, as ink on paper: white takes the colour, and dark text stays dark.
Over the empty board it SHALL show its own colour. It SHALL look the same while it is drawn and afterwards. On a
dark fill it is hardly seen.

#### Scenario: Dark stays dark
- **WHEN** the user draws a yellow mark over a white area and a black one
- **THEN** the white area is yellow under the mark, and the black one is still nearly black

#### Scenario: The same while drawing
- **WHEN** the user draws a mark over a light blue area and lets go
- **THEN** the area has the same colour under the mark before and after the release

### Requirement: Where a mark lies
A mark SHALL lie in the drawing order where it was drawn, above what was there and below what comes later. Where it
crosses itself it SHALL keep one even colour; where two marks overlap, both SHALL darken what is below.

#### Scenario: In its place in the drawing order
- **WHEN** the user draws a mark over a light blue rectangle and brings the rectangle to the front
- **THEN** the rectangle covers the mark

#### Scenario: One mark over itself
- **WHEN** the user draws a mark that crosses itself, and then a second one across it
- **THEN** the first is no darker where it crosses itself, and darker where the second crosses it

### Requirement: Colours for marks
The highlighter SHALL offer six colours: yellow `#ffeb3b`, green `#a9e34b`, blue `#74c0fc`, purple `#b197fc`, pink `#faa2c1`
and orange `#ffc078`, and all others behind a button, whose palette SHALL begin with the six. When the page loads it SHALL
be yellow and 30 canvas units wide, as high as a line of text in the usual size.

#### Scenario: Yellow and broad at first
- **WHEN** the page has loaded and the user draws with the highlighter
- **THEN** the mark is yellow and 30 units wide

### Requirement: Its own colour and width
The highlighter's colour and width SHALL be kept apart from those of the pen and all other objects. A pick for selected
marks SHALL count for the next mark, and one for marks and other objects together for both.

#### Scenario: Apart from the pen
- **WHEN** the user picks red for the pen, then pink and 16 for the highlighter, and goes back to the pen
- **THEN** the pen is red and 3 wide, and the highlighter pink and 16 wide when it is picked again

#### Scenario: Another colour for a mark
- **WHEN** a mark is selected and the user picks blue and 12
- **THEN** the mark and the next one are blue and 12 wide, and the pen is still black and 3 wide

### Requirement: Straight marks
While Shift is held, the mark being drawn SHALL be one straight line from its start towards the pointer, level, upright or in steps of 45°,
and the hint bar SHALL say so. Without Shift it SHALL be as drawn by hand.

#### Scenario: Straight with Shift
- **WHEN** the user draws a wavy mark to the right, holds Shift and lets go of the button
- **THEN** the mark is one level line

#### Scenario: Let go of Shift
- **WHEN** the user presses Shift while drawing a mark and lets go of the key again
- **THEN** the mark is level while the key is held and wavy afterwards

### Requirement: Marks stay marks
Neither Recognise shapes nor Tidy up SHALL turn a mark into a shape or an arrow head.

#### Scenario: No shape from a mark
- **WHEN** Recognise shapes is on, the user draws a straight mark, and later tidies it up together with a straight pen stroke
- **THEN** the mark stays, and only the pen stroke becomes a line

### Requirement: Marks in a file
That a stroke is a mark SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are
written in format version 20 or higher from then on, so that a malzeit without a highlighter says that the file is from
a newer version. Strokes in older files SHALL stay pen strokes.

#### Scenario: A mark in a file
- **WHEN** the user saves a board with a mark and opens the file again
- **THEN** the mark is back as it was

### Requirement: Marks in an export
A PNG and an SVG SHALL show marks in the colours of the board.

#### Scenario: Marks in a PNG
- **WHEN** the user exports a yellow mark over a white, a black and a light blue area as PNG
- **THEN** each area has the colour it has on the board under the mark

#### Scenario: Marks in an SVG
- **WHEN** the user exports the same as SVG and opens the file in a browser
- **THEN** each area has the colour it has on the board under the mark

### Requirement: Marks in a room
The others in a room SHALL see a mark grow while it is drawn, mixed with the board as for the person who draws it.

#### Scenario: Others see the mark grow
- **WHEN** Stefan draws a mark over a light blue rectangle in a room with Anna
- **THEN** Anna sees the rectangle's colour mixed with the mark's before and after the release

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
