## MODIFIED Requirements

### Requirement: Copy a style
Ctrl+Shift+C (Command for Ctrl on macOS) and Copy style SHALL keep the style of the selected objects: line
colour, width, line style, heads, route, fill, corners, text size, font, text colour and note colour,
defaults included. Of
several objects it SHALL keep what those that have an attribute share. The clipboard SHALL stay as it is. The
style SHALL stay until another is copied or the page is closed. Objects without one, as an image, SHALL give
a notice and leave the style copied before.

#### Scenario: The clipboard stays
- **WHEN** the user copies a note, then the style of a rectangle, and presses Ctrl+V
- **THEN** the board has a second note

#### Scenario: Style of several
- **WHEN** the user copies the style of a red rectangle 3 wide and a red rectangle 8 wide and pastes it onto a black line 1 wide
- **THEN** the line is red and still 1 wide

#### Scenario: Nothing to copy
- **WHEN** a frame is selected and the user presses Ctrl+Shift+C
- **THEN** a notice says that there is no style to copy

#### Scenario: The text colour goes along
- **WHEN** the user copies the style of a shape with white text and pastes it onto one with text as the outline
- **THEN** the second text is white too

#### Scenario: Paste a font
- **WHEN** the user copies the style of a handwritten text and pastes it onto one in Sans, and then that of a text without a font
- **THEN** the text is handwritten, and then in the system's font

### Requirement: Paste a style
Ctrl+Shift+V and Paste style SHALL give each selected object the copied attributes it has itself and leave out
the rest, as one change. A connector's line style and a shape's outline style SHALL count as one attribute.
Locked objects SHALL stay as they are, new objects SHALL look as before, and a shape with a meaning SHALL keep
its corners. When nothing fits, or no style is copied, a notice SHALL say so.

#### Scenario: From arrow to arrow
- **WHEN** the user copies the style of a red dashed line 6 wide without heads and pastes it onto a black arrow
- **THEN** the arrow is red, dashed, 6 wide and has no head, and its text and ends are as before

#### Scenario: From an arrow to a shape
- **WHEN** the user copies the style of a red dashed arrow and pastes it onto a rectangle filled light blue
- **THEN** the rectangle's outline is red and dashed, and its fill is still light blue

#### Scenario: Undo a paste
- **WHEN** the user pastes a style onto three objects and presses Ctrl+Z
- **THEN** all three look as before

#### Scenario: Nothing fits
- **WHEN** the user copies the style of a note and pastes it onto a pen stroke
- **THEN** the stroke is unchanged, and a notice says that nothing of the style fits

#### Scenario: Nothing copied yet
- **WHEN** the user presses Ctrl+Shift+V with a rectangle selected before any style was copied
- **THEN** a notice says how to copy one

#### Scenario: In a text
- **WHEN** a style is copied and the user presses Ctrl+Shift+V while writing in a note
- **THEN** the note's colour stays, and the browser pastes the clipboard's text
