## ADDED Requirements

### Requirement: Shadow in a style
A copied style SHALL hold the shadow of a shape, also None, and that of an image that has one. An image without a shadow SHALL have no style to copy. Pasted, a shadow SHALL go to shapes and images.

#### Scenario: From a button to a screenshot
- **WHEN** the user copies the style of a raised shape and pastes it onto an image
- **THEN** the image is raised too

## MODIFIED Requirements

### Requirement: Copy a style
Ctrl+Shift+C (Command for Ctrl on macOS) and Copy style SHALL keep the style of the selected objects: line
colour, width, line style, heads, route, fill, corners, shadow, text size, font, text colour and note colour,
defaults included. Of
several objects it SHALL keep what those that have an attribute share. The clipboard SHALL stay as it is. The
style SHALL stay until another is copied or the page is closed. Objects without one, as a frame, SHALL give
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
