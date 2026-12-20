## ADDED Requirements

### Requirement: Pasted pictures with too many pixels
A PNG or JPEG the user pastes or drops whose header declares more than 100,000,000 pixels SHALL
NOT be added and SHALL NOT be decoded: a message SHALL say that it has more than 100 million
pixels, and the board SHALL stay as it was. A smaller one SHALL be scaled down as "Large
pictures are scaled down" says.

#### Scenario: A picture that declares 30,000 by 30,000 pixels is dropped
- **WHEN** the user drops a PNG whose header declares 30,000 by 30,000 pixels
- **THEN** a message says the picture has more than 100 million pixels and was not added, and the board is unchanged

#### Scenario: A 48-megapixel photo
- **WHEN** the user pastes a JPEG photo of 8000 by 6000 pixels
- **THEN** the image is added, its picture scaled down to at most 4,000,000 pixels

### Requirement: Received pictures with too many pixels
A stored picture whose header declares more than 16,000,000 pixels SHALL NOT be decoded or
shown, whether it comes from a file, the clipboard, the browser's storage or a room. A file or
clipboard content that holds one SHALL be refused as content malzeit cannot draw; in a room the
image SHALL stay a grey box.

#### Scenario: A file with a picture of too many pixels
- **WHEN** the user opens a `.malzeit` file whose image's picture declares 30,000 by 30,000 pixels
- **THEN** a message says the file holds something malzeit cannot draw, and the board is unchanged
