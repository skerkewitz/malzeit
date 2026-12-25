## ADDED Requirements

### Requirement: The quick bar and the rotate handle
The quick bar SHALL leave the rotate handle (see "Rotate by the handle" in `move-and-resize`) free, as it does the connect dots.

#### Scenario: Clear of the rotate handle
- **WHEN** the user selects an image in the middle of the board
- **THEN** the quick bar is above the image's rotate handle and does not cover it

## MODIFIED Requirements

### Requirement: Arranging in the More menu
Between editing and Export…, More SHALL hold Group (Ctrl+G) when the bar's objects without the frames
among them are more than one object or group, Ungroup (Ctrl+Shift+G) when they hold a group, Rotate right (Shift+R) and Rotate left (Shift+L)
when they can be rotated (see "What can be rotated" in `move-and-resize`), Bring to front (PgUp), Bring forward
(Shift+PgUp), Send backward (Shift+PgDn), Send to back (PgDn) and Lock (Ctrl+Shift+L). See
`arranging` for what they do.

#### Scenario: Group from the menu
- **WHEN** two notes are selected and the user chooses Group in More, and then opens More again
- **THEN** the menu has Ungroup in place of Group

#### Scenario: Group from the menu with a frame
- **WHEN** a frame and two notes beside it are selected and the user chooses Group in More
- **THEN** the notes are a group, and the notice of Ctrl+G shows (see "Frames are not grouped" in `arranging`)

#### Scenario: Arrange from a pinned bar
- **WHEN** the quick bar of a rectangle is pinned, an ellipse drawn later is selected, and the user chooses Bring to front in the pinned bar's More
- **THEN** the rectangle is above the ellipse, and the ellipse is still selected

#### Scenario: Rotate from the menu
- **WHEN** an image is selected and the user chooses Rotate right in More, and then Rotate left
- **THEN** the image is turned by 90° to the right, and then as before
