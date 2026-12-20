## ADDED Requirements

### Requirement: Boards kept by an older malzeit
A board an older malzeit kept in the browser SHALL come back after malzeit is updated, with its
objects, name, saved state and view, as a file of that version opens (see `board-files`, "Files
of older malzeit").

#### Scenario: After an update
- **WHEN** malzeit 0.2.0 kept a board with a stroke, a rectangle and an image, and the user opens the newer malzeit at the same address
- **THEN** the board is back, the rectangle a shape, the stroke where it was and the image with its picture

### Requirement: A large board is kept
The browser SHALL keep a board of nine 4K screens full of handwriting, about 4,000 objects and
700,000 pen points, within the 5 million characters a browser keeps for a page.

#### Scenario: Nine screens of handwriting
- **WHEN** the user opens a file with nine 4K screens full of handwriting and reloads the page
- **THEN** the board is back
