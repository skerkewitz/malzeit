# copy-style Delta

## ADDED Requirements

### Requirement: The style of a frame
A copied style SHALL hold the fill, the gradient and the outline of a frame, and paste between frames and shapes. The thin edge SHALL go from frame to
frame, and leave the lines of other objects as they are. No fill SHALL NOT be pasted onto a frame that would have no outline either.

#### Scenario: From a rectangle to a frame
- **WHEN** the user copies the style of a dark rectangle with a red dashed outline 6 wide and pastes it onto a frame
- **THEN** the frame has the same fill and outline, and its name and what it holds are as before

#### Scenario: The thin edge goes along
- **WHEN** the user copies the style of a light blue frame with the thin edge and pastes it onto a frame with a red outline and a rectangle with one
- **THEN** both are light blue, the frame has the thin edge, and the rectangle's outline is still red

## MODIFIED Requirements

### Requirement: Copy a style
Ctrl+Shift+C (Command for Ctrl on macOS) and Copy style SHALL keep the style of the selected objects: line
colour, width, line style, heads, route, fill, corners, shadow, text size, font, text colour and note colour,
defaults included. Of
several objects it SHALL keep what those that have an attribute share. The clipboard SHALL stay as it is. The
style SHALL stay until another is copied or the page is closed. Objects without one SHALL give
a notice and leave the style copied before.

#### Scenario: The clipboard stays
- **WHEN** the user copies a note, then the style of a rectangle, and presses Ctrl+V
- **THEN** the board has a second note

#### Scenario: Style of several
- **WHEN** the user copies the style of a red rectangle 3 wide and a red rectangle 8 wide and pastes it onto a black line 1 wide
- **THEN** the line is red and still 1 wide

#### Scenario: Nothing to copy
- **WHEN** an image without a shadow is selected and the user presses Ctrl+Shift+C
- **THEN** a notice says that there is no style to copy

#### Scenario: The text colour goes along
- **WHEN** the user copies the style of a shape with white text and pastes it onto one with text as the outline
- **THEN** the second text is white too

#### Scenario: Paste a font
- **WHEN** the user copies the style of a handwritten text and pastes it onto one in Sans, and then that of a text without a font
- **THEN** the text is handwritten, and then in the system's font
