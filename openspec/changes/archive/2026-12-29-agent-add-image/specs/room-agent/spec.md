# room-agent Specification

## ADDED Requirements

### Requirement: Add an image from a file
The tool SHALL add an image from a PNG or JPEG file that the agent names in the new image, by a path that counts from the folder in which the command
runs. The content of the file SHALL say what it is, and not its name. The picture SHALL be in the room before the change that shows it, and SHALL
go there once, however often the agent adds it.

#### Scenario: A screenshot from the project
- **WHEN** the agent adds an image with the path of a screenshot, relative to the folder it works in
- **THEN** everyone in the room sees the screenshot

#### Scenario: The same file twice
- **WHEN** the agent adds two images from the same file, and later a third one
- **THEN** the board has three images, and the picture went to the room once

### Requirement: What does not go to the room
When anything in the list is wrong, no picture SHALL go to the room. What a file tells beside its picture, such as where a photo was taken, SHALL NOT
go to the room either.

#### Scenario: A mistake beside the picture
- **WHEN** the agent's list has an image from a file and a note in the colour "teal"
- **THEN** the board is unchanged, and the picture is not in the room

#### Scenario: A photo with its place
- **WHEN** the agent adds a photo whose metadata says where it was taken
- **THEN** the picture in the room looks the same and does not say it

### Requirement: How large an image from a file is
An image from a file for which the agent gives no size SHALL have one unit for each pixel, made smaller with its proportions until it is at most 1536 wide and
864 high, 80% of a full HD screen. When the agent gives the width or the height, the other SHALL follow from the proportions of the picture. When it
gives both, they SHALL count (see "How a picture sits in its box" in `images`). The answer SHALL say how large each image is.

#### Scenario: A screenshot without a size
- **WHEN** the agent adds an image from a screenshot 800 pixels wide and 600 high without a size
- **THEN** the image is 800 units wide and 600 high

#### Scenario: A screenshot of a 4K screen
- **WHEN** the agent adds an image from a screenshot 3840 pixels wide and 2160 high without a size
- **THEN** the image is 1536 units wide and 864 high

#### Scenario: Only the width of an image
- **WHEN** the agent adds an image from a screenshot 800 pixels wide and 600 high with a width of 400
- **THEN** the image is 300 units high

### Requirement: The proportions of an image from a file
The proportions of a picture file SHALL be those a browser shows, also when a camera turned the picture. The image SHALL keep its proportions when it
is resized, as a pasted one.

#### Scenario: A photo taken upright from a file
- **WHEN** the agent adds a photo whose pixels lie on their side, 800 wide and 600 high, with the note that the camera was held upright
- **THEN** the image is 600 units wide and 800 high

### Requirement: Picture files the tool refuses
The tool SHALL refuse a file that it cannot read, that is no PNG or JPEG, or that is above the limits of `room-server` for one picture (4 MB and 16 million pixels),
and a picture for which the room has no space left. It SHALL name the file and the reason, with the limit when there is one, and SHALL NOT make a picture
smaller. The board SHALL stay as it was.

#### Scenario: A photo of 48 megapixels
- **WHEN** the agent adds an image from a JPEG 8000 pixels wide and 6000 high
- **THEN** the tool refuses it, names the file and says that a picture may have 16 million pixels

#### Scenario: A text called picture.png
- **WHEN** the agent adds an image from a text file with the name `picture.png`
- **THEN** the tool refuses it and says that it is neither a PNG nor a JPEG

#### Scenario: The agent's picture and a full room
- **WHEN** the pictures of a room leave less space than the agent's picture needs
- **THEN** the tool refuses it, names the file and the limit of the room, and the board is unchanged

## MODIFIED Requirements

### Requirement: Try a change
On request, the tool SHALL take a list of changes, check it as for a change, and say how large its texts and its images from files would be and what it
would warn of, without changing the board, the agent's names or what it can take back. It SHALL check the picture files of the list and SHALL NOT put them into the room.

#### Scenario: Try a change
- **WHEN** the agent tries a list with a text that would cover a box
- **THEN** it gets the size of the text and the warning, and Stefan's board stays as it is

#### Scenario: Try an image from a file
- **WHEN** the agent tries a list with an image from a file
- **THEN** it gets the size the image would have, and the picture is not in the room
