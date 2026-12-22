## MODIFIED Requirements

### Requirement: Pictures that are too large
A picture that is still larger than the server takes for one picture (see "Limits on room
pictures" in `room-server`) after scaling and encoding, in a room or not, or that the browser cannot
read, SHALL NOT be added: a message SHALL say why, and the board SHALL stay as it was.

#### Scenario: A broken file
- **WHEN** the user drops a file named `photo.jpg` that does not hold a picture
- **THEN** a message says the picture cannot be read, and the board is unchanged

### Requirement: A room without space for a picture
When the server refuses a picture because the room's pictures would pass their limit (see
"Limits on room pictures" in `room-server`), malzeit SHALL say that the room has no space for more
pictures, and the image SHALL NOT be on anyone's board. Sharing a board whose pictures pass the
limit SHALL fail with the same message.

#### Scenario: The room is full
- **WHEN** a room's pictures are 1 MB short of their limit and the user pastes a picture of 2 MB
- **THEN** a message says the room has no space for more pictures, and no one sees the image
