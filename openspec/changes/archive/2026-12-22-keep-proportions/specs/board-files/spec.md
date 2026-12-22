## ADDED Requirements

### Requirement: Kept proportions in a file
A file SHALL hold, for each shape, image and note that keeps its proportions, that it does; the
ratio itself is the object's width and height. Objects that do not keep them SHALL hold nothing
for it.

#### Scenario: Kept proportions come back
- **WHEN** the user saves a board with a circle, a pasted screenshot and a note that keeps its proportions, and opens the file again
- **THEN** the three keep their proportions

### Requirement: Kept proportions of older malzeit
An image, shape or note saved without the setting, as by every malzeit before 0.7.0, SHALL open
without Keep proportions, so that it resizes as it did.

#### Scenario: An old image takes any proportions
- **WHEN** the user opens a file saved by malzeit 0.6.0 with an image
- **THEN** the image does not keep its proportions
