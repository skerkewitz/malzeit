## MODIFIED Requirements

### Requirement: Limits on room pictures
The server SHALL refuse a picture that is not a PNG or JPEG, that is larger than 4 MB
(4,194,304 bytes), whose header declares no width and height or more than 16,000,000 pixels, or
that would bring the pictures of its room above 100 MB (104,857,600 bytes), with an error status
that says which, and SHALL go on serving every room. The size SHALL be read from the header
without decoding the picture.

#### Scenario: Too large
- **WHEN** a client puts a 5 MB picture into a room
- **THEN** the server refuses it with an error status

#### Scenario: Too many pixels
- **WHEN** a client puts a PNG of a few kilobytes whose header declares 30,000 by 30,000 pixels
- **THEN** the server refuses it with an error status and keeps nothing

#### Scenario: The room is full
- **WHEN** a room's pictures add up to 99 MB and a client puts another picture of 2 MB
- **THEN** the server refuses it with an error status, and the room keeps its other pictures
