## ADDED Requirements

### Requirement: See a picture of the board
On request, the tool SHALL save a PNG picture of the whole board, of one frame or of an area of the board, and SHALL say
where the file is, which part of the board it shows and how many pixels a board unit takes. The open malzeit tab of
somebody in the room SHALL draw it, so that nothing needs to be installed for it. Unless the agent names a file, the
pictures SHALL be readable only by the user and SHALL be deleted when the agent's stay ends.

#### Scenario: Handwriting in a picture
- **WHEN** Stefan has drawn with the pen and the agent asks for a picture of the board
- **THEN** the tool prints the path of a PNG that shows the strokes where they are on the board, in their colours

#### Scenario: Right after its own change
- **WHEN** the agent adds a filled box and then asks for a picture
- **THEN** the picture shows the box

#### Scenario: One frame
- **WHEN** the agent asks for a picture of one of two frames
- **THEN** the picture shows that frame with its title and what lies in it, and not the other frame

#### Scenario: A tab in the background
- **WHEN** the only open tab of the room is hidden behind another one, and the agent asks for a picture
- **THEN** the picture shows the board as it is now, also what changed while the tab was hidden

#### Scenario: The files go with the agent
- **WHEN** the agent has looked at the board twice and leaves
- **THEN** both files are gone, and a picture it saved to a file of its own choice is still there

### Requirement: What a picture shows
A picture SHALL show the objects as malzeit draws them, on white, without the selection, the pointers and what is still
being drawn. Its longest side SHALL be at most 1568 pixels, and a board unit at most two pixels. When a diagram or an
image could not be drawn in time and shows as a grey box, the tool SHALL say how many there are.

#### Scenario: A large board
- **WHEN** the agent asks for a picture of a board 10,000 units wide
- **THEN** the picture is 1568 pixels wide

#### Scenario: An image that is missing
- **WHEN** the picture of an image on the board cannot be had, and the agent asks for a picture of the board
- **THEN** the tool saves the picture and says that one object shows as a grey box

### Requirement: When there is no picture
When there is no picture, the tool SHALL say why and end with an error: nobody has the room open in a browser, no tab
answered, too many pictures were asked for, the board is empty, there is no such frame, or the connection was lost. The other
commands SHALL work while a picture is on its way.

#### Scenario: Nobody has the board open
- **WHEN** nobody in the room has it open in a browser and the agent asks for a picture
- **THEN** the tool says at once that somebody has to open the room in a browser

#### Scenario: Reading meanwhile
- **WHEN** a tab takes seconds to draw the picture and the agent reads the board meanwhile
- **THEN** the agent gets the objects without waiting for the picture
