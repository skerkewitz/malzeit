# images Specification

## Purpose

Putting pictures on the board, most of all screenshots pasted during a call: how a picture
gets in, how it is made small enough, where and how large it appears, and how it is shared in
a room.

## Requirements

### Requirement: Paste a picture
When the clipboard holds a picture and no copied malzeit objects, pasting SHALL add the picture
as an image, centred under the pointer when the pointer is over the canvas, otherwise in the
middle of the canvas. The image SHALL be selected and the Select tool active. Copied malzeit
objects SHALL win over a picture, and a picture over text. A picture that the clipboard holds
only as a web address SHALL NOT be loaded.

#### Scenario: Paste a screenshot
- **WHEN** the user takes a screenshot of a window with the system's screenshot tool and presses Ctrl+V over the canvas
- **THEN** the board has an image of the screenshot centred under the pointer, and it is selected

#### Scenario: Copy image in a browser
- **WHEN** the user chooses "Copy image" on a picture in another browser tab and pastes into malzeit
- **THEN** the board has an image of that picture

#### Scenario: Windows clipboard history
- **WHEN** the user pastes an earlier screenshot from the Windows clipboard history (Windows+V)
- **THEN** the board has an image of that screenshot

### Requirement: Drop a picture
A PNG, JPEG, GIF, WebP or BMP file dropped onto the canvas SHALL become an image centred where
it was dropped. Several picture files dropped at once SHALL each become an image, placed side
by side from the drop point to the right, and SHALL be selected together. Of an animated
picture, the first frame SHALL be taken.

#### Scenario: Drop a screenshot file
- **WHEN** the user drags a PNG file from the file manager onto the canvas
- **THEN** the board has an image of it, centred where it was dropped

#### Scenario: Drop two pictures
- **WHEN** the user drops two JPEG files at once
- **THEN** the board has two images side by side, both selected

### Requirement: Where and how large an image appears
A new image SHALL appear at the size at which one of its pixels covers one pixel of the
screen at the current zoom. When that is wider or higher than 80% of the visible board, it
SHALL be made smaller, keeping its proportions, until it fits. A picture that was scaled down
on the way in SHALL appear at the size its original would have had.

#### Scenario: A small screenshot at 100%
- **WHEN** the zoom is 100% on a screen with one screen pixel per page pixel, and the user pastes a screenshot 800 pixels wide and 600 high
- **THEN** the image is 800 board units wide and 600 high

#### Scenario: Zoomed in
- **WHEN** the zoom is 200% on the same screen and the user pastes the same screenshot
- **THEN** the image is 400 board units wide and 300 high

#### Scenario: Larger than the board
- **WHEN** the visible board is 1000 by 800 pixels at 100% zoom and the user pastes a picture 2000 by 1000 pixels
- **THEN** the image is 800 board units wide and 400 high

### Requirement: Large pictures are scaled down
A picture with more than 4,000,000 pixels SHALL be scaled down, keeping its proportions, to at
most 4,000,000 pixels before it is stored. A smaller picture SHALL keep its pixels.

#### Scenario: A 4K screenshot
- **WHEN** the user pastes a screenshot 3840 pixels wide and 2160 high
- **THEN** the stored picture is about 2666 by 1500 pixels

#### Scenario: A full HD screenshot
- **WHEN** the user pastes a screenshot 1920 by 1080 pixels
- **THEN** the stored picture is 1920 by 1080 pixels

### Requirement: PNG or JPEG
A picture SHALL be stored as PNG when its PNG is at most 1 MB (1,048,576 bytes), so that text
and fine lines stay sharp. A picture whose PNG is larger SHALL be stored as a JPEG of quality
0.85, with transparent parts made white, unless that JPEG is not smaller than the PNG, in which
case the PNG SHALL be stored.

#### Scenario: A screenshot of code
- **WHEN** the user pastes a screenshot of an editor whose PNG is 300 KB
- **THEN** the picture is stored as that PNG

#### Scenario: A photo
- **WHEN** the user pastes a photo whose PNG would be 5 MB
- **THEN** the picture is stored as a JPEG, smaller than 5 MB

### Requirement: Pictures that are too large
A picture that is still larger than the server takes for one picture (see "Limits on room
pictures" in `server`) after scaling and encoding, in a room or not, or that the browser cannot
read, SHALL NOT be added: a message SHALL say why, and the board SHALL stay as it was.

#### Scenario: A broken file
- **WHEN** the user drops a file named `photo.jpg` that does not hold a picture
- **THEN** a message says the picture cannot be read, and the board is unchanged

### Requirement: Name and description
Every image SHALL have an ID, given when it is added, that never changes. The user SHALL be
able to give an image a name of up to 200 characters and a description of up to 5000
characters; both are empty at first. The name and description SHALL be saved with the board
and shared in a room.

#### Scenario: Name an image
- **WHEN** the user selects an image, types "Login error" as its name and saves the board
- **THEN** the file holds the image with the name "Login error", and opening it shows the name again

### Requirement: Images in a room
In a room, an image someone adds SHALL appear on everyone's board. Until its picture has
arrived, a grey box of the image's size SHALL mark its place. Sharing a board with images and
joining a room SHALL bring the pictures with the board.

#### Scenario: A colleague pastes a screenshot
- **WHEN** two people are in a room and one pastes a screenshot
- **THEN** the other sees the image on their board

#### Scenario: Share a board with images
- **WHEN** the user shares a board that holds two images and a colleague joins
- **THEN** the colleague's board shows both pictures

### Requirement: A room without space for a picture
When the server refuses a picture because the room's pictures would pass their limit (see
"Limits on room pictures" in `server`), malzeit SHALL say that the room has no space for more
pictures, and the image SHALL NOT be on anyone's board. Sharing a board whose pictures pass the
limit SHALL fail with the same message.

#### Scenario: The room is full
- **WHEN** a room's pictures are 1 MB short of their limit and the user pastes a picture of 2 MB
- **THEN** a message says the room has no space for more pictures, and no one sees the image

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
