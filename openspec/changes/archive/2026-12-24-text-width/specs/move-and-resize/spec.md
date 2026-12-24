## ADDED Requirements

### Requirement: The sides of a text
When a single text is selected, dragging the left or right side of its frame SHALL set its width (see "The width of a
text" in `text-tool`): the opposite side stays, the text size stays, and the height follows from the lines. The side
SHALL snap as a resized edge does (see `layout`), and the width SHALL NOT become less than the text size. A click on a
side SHALL change nothing, and a double-click SHALL take the width away.

#### Scenario: Make a caption narrower
- **WHEN** a text without a width is selected and the user drags its right side to half its length
- **THEN** its left side and its size are as before, its lines wrap at the new width, and Ctrl+Z makes it one line again

#### Scenario: Drag the left side
- **WHEN** a text with a width is selected and the user drags its left side 40 pixels to the left
- **THEN** the text is 40 wider, and its right side is where it was

#### Scenario: A side snaps
- **WHEN** the user drags the right side of a text to 4 pixels short of the right edge of a rectangle below it
- **THEN** the right edges are in line

#### Scenario: Take the width away at a side
- **WHEN** a text with a width is selected and the user double-clicks its right side
- **THEN** the text has no width, its lines break only where typed, and it is not open for writing

### Requirement: The width of a text at a corner
Dragging a corner SHALL scale the width of a text with its size, so that the lines break where they did.

#### Scenario: A corner scales the width
- **WHEN** a text of size 24 with a width of 200 is selected and the user drags a corner until the selection is twice as wide
- **THEN** the text has the size 48 and a width of 400, and its lines break where they did
