# quick-bar

## MODIFIED Requirements

### Requirement: Arranging in the More menu
Between editing and Export…, More SHALL hold Group (Ctrl+G) when the bar's objects without the frames
among them are more than one object or group, Ungroup (Ctrl+Shift+G) when they hold a group, Bring to front (PgUp), Bring forward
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
