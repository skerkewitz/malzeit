# board-files Delta

## MODIFIED Requirements

### Requirement: Markdown and alignment of shapes and texts in a file
A file SHALL hold for each shape and text whether it reads its text as Markdown, and for each shape
whether its text is aligned left or right. Files are written in format version 22 or
higher from then on. Shapes and texts of a file saved before format version 14 SHALL
open with Markdown off, shapes with their text centred, and look as they did. The same SHALL hold on
the clipboard, in what the browser keeps, and in a room.

#### Scenario: Shape text comes back
- **WHEN** the user saves a board with a rectangle with Markdown on whose text is aligned left and a text with Markdown off, and opens the file again
- **THEN** the rectangle shows its text formatted and aligned left, and the text shows as typed

#### Scenario: An old shape and an old text
- **WHEN** the user opens a file saved by malzeit 0.7.0 with a diamond and a text whose texts are "**API**"
- **THEN** both show "**API**" as before, and the inspector shows Plain pressed for each

#### Scenario: Text aligned right comes back
- **WHEN** the user saves a board with a rectangle whose text is aligned right, and opens the file again
- **THEN** the text of the rectangle is aligned right
