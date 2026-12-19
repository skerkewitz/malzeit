# Spec Delta

## ADDED Requirements

### Requirement: Room pictures
The server SHALL take the pictures of a room's images from the people in it and give them to
everyone in the room, keeping them in memory with the room. A picture SHALL be named by the
SHA-256 hash of its bytes, and once taken it SHALL NOT change. When the server stops, the
pictures SHALL be gone with the rooms.

#### Scenario: Load a colleague's picture
- **WHEN** one person in a room puts a picture on the server and another asks for it by its name
- **THEN** the server gives the second person the same bytes

#### Scenario: A picture that does not match its name
- **WHEN** a client puts bytes under a name that is not their hash
- **THEN** the server refuses them with an error status and keeps nothing

### Requirement: Limits on room pictures
The server SHALL refuse a picture that is not a PNG or JPEG, that is larger than 4 MB
(4,194,304 bytes), or that would bring the pictures of its room above 100 MB (104,857,600
bytes), with an error status that says which, and SHALL go on serving every room.

#### Scenario: Too large
- **WHEN** a client puts a 5 MB picture into a room
- **THEN** the server refuses it with an error status

#### Scenario: The room is full
- **WHEN** a room's pictures add up to 99 MB and a client puts another picture of 2 MB
- **THEN** the server refuses it with an error status, and the room keeps its other pictures
