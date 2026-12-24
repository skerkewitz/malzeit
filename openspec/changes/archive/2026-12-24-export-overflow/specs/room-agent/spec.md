## MODIFIED Requirements

### Requirement: What a picture shows
A picture SHALL show the objects as malzeit draws them, on white, without the selection, the pointers and what is still
being drawn. A picture of the whole board or of a frame SHALL hold everything that is drawn of the objects or of the
frame, as an export does (see "Crop" in `board-export`). Its longest side SHALL be at most 1568 pixels, and a board unit at most two pixels. When a diagram or an
image could not be drawn in time and shows as a grey box, the tool SHALL say how many there are.

#### Scenario: A large board
- **WHEN** the agent asks for a picture of a board 10,000 units wide
- **THEN** the picture is 1568 pixels wide

#### Scenario: Text outside a shape in a picture
- **WHEN** a rectangle with the text fit Overflow has more lines than it has room for, and the agent asks for a picture of the board
- **THEN** the picture shows all the lines

#### Scenario: An image that is missing
- **WHEN** the picture of an image on the board cannot be had, and the agent asks for a picture of the board
- **THEN** the tool saves the picture and says that one object shows as a grey box
