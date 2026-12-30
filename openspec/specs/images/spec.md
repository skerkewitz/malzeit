# images Specification

## Purpose

Putting pictures on the board, most of all screenshots pasted during a call: how a picture
gets in, how it is made small enough, where and how large it appears, and how it is shared in
a room.

## Requirements

### Requirement: Paste a picture
When the clipboard holds a picture and no copied malzeit objects, pasting SHALL add the picture
as an image, centred under the pointer when the pointer is over the canvas, otherwise in the
middle of the canvas. The image SHALL be selected and the Select tool active, unless
the user went on meanwhile (see "What is ready late" in `clipboard`). Copied malzeit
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
by side from the drop point to the right, and SHALL be selected together, unless the user
went on meanwhile (see "What is ready late" in `clipboard`). Of an animated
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
pictures" in `room-server`) after scaling and encoding, in a room or not, or that the browser cannot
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
"Limits on room pictures" in `room-server`), malzeit SHALL say that the room has no space for more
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

### Requirement: How a picture sits in its box
Every image SHALL have a mode: Fill, the mode of a new image, where the picture covers the box
with its proportions, centred, and what sticks out is cut off; Fit, where the whole picture
shows with its proportions, centred, and the rest of the box is empty; or Crop, where the
picture keeps the size and place it was given and the box is a window onto it. The mode and the
crop SHALL be saved with the board and shared in a room.

#### Scenario: A new image is in Fill
- **WHEN** the user pastes a screenshot
- **THEN** the image is in Fill, and the file holds no mode for it

#### Scenario: Fill covers the box
- **WHEN** an image of a 400 by 300 screenshot in Fill is resized to 400 by 150
- **THEN** the middle of the screenshot fills the box, and its top and bottom are cut off

#### Scenario: Fit shows the whole picture
- **WHEN** an image of a 400 by 300 screenshot in Fit is resized to 400 by 150
- **THEN** the whole screenshot shows, 200 by 150 in the middle of the box, and the sides are empty

#### Scenario: Crop keeps the picture where it is
- **WHEN** an image in Crop is made smaller from its bottom right corner
- **THEN** the picture stays where it was on the board, and less of it shows

### Requirement: Pictures that a camera turned
Where an image's picture is a JPEG that says that the camera was held on its side or upside down, the picture SHALL be shown upright, and its proportions SHALL be those
it then has: on the board, in every mode, while cropping and in exports.

#### Scenario: A photo taken upright
- **WHEN** a room has an image of a photo whose pixels lie on their side, 60 wide and 40 high, with the note that the camera was held upright
- **THEN** the image shows the photo upright, 40 wide and 60 high, and does so after a switch to Crop and in an SVG

### Requirement: Cropping
Crop in the image's quick bar, a double-click on the image, Enter with only it selected, or choosing Crop as its mode SHALL
open cropping from what the image showed. While cropping, the whole picture SHALL show,
dimmed outside the box. A drag on the picture SHALL move it, a drag on its corner SHALL scale
it with its proportions, and Reset SHALL fit it into the box as Fit does. Enter, Escape or a
press elsewhere SHALL end cropping; all of it SHALL be one change in the history.

#### Scenario: Move the picture
- **WHEN** the user clicks Crop in an image's quick bar and drags the picture 50 left and 30 up
- **THEN** the picture moves inside the box, the part now outside the box shows dimmed, and after Enter it is cut off

#### Scenario: Scale the picture
- **WHEN** the user double-clicks an image and drags a corner of its picture inwards
- **THEN** the picture becomes smaller with its proportions, and the box stays as it was

#### Scenario: End with Enter
- **WHEN** the user moves the picture twice while cropping and presses Enter
- **THEN** cropping ends, and the image keeps the last place of its picture

#### Scenario: Undo cropping
- **WHEN** the user crops an image in Fill, ends cropping and presses Ctrl+Z
- **THEN** the image is in Fill again, as before cropping

#### Scenario: End with a click elsewhere
- **WHEN** the user moves the picture while cropping and clicks the empty board
- **THEN** cropping ends, the picture stays where it was put, and nothing is selected

#### Scenario: Reset the crop
- **WHEN** the user moves the picture of an image 400 by 150 while cropping and clicks Reset in its quick bar
- **THEN** the whole picture shows, 200 by 150 in the middle of the box, and the image stays in Crop

#### Scenario: Crop starts from what was shown
- **WHEN** the user chooses Crop for an image in Fill whose box is flatter than its picture
- **THEN** the image shows the same part of the picture as before, now in Crop

### Requirement: New images keep their proportions
A new image, pasted or dropped, SHALL keep its proportions (see "Keep proportions" in
`move-and-resize`), so that it is not distorted by a resize. Fill, Fit and Crop SHALL work as
before on a box whose proportions differ from its picture's; to get such a box, the user switches
Keep proportions off first. In Crop, a resize of the box SHALL keep the box's proportions while
the setting is on, and the picture SHALL stay where it is.

#### Scenario: A pasted screenshot keeps its proportions
- **WHEN** the user pastes a screenshot that makes an image 400 by 300 and drags its bottom right handle 200 pixels left and 200 pixels up, without Shift
- **THEN** the image is 200 wide and 150 high and shows the whole screenshot

#### Scenario: A flat box for a screenshot
- **WHEN** the user pastes a screenshot that makes an image 400 by 300, switches Keep proportions off and drags its bottom right handle 250 pixels up
- **THEN** the image is 400 wide and 50 high, and shows the middle of the screenshot, as Fill does

#### Scenario: Crop keeps the window's proportions
- **WHEN** a new image 400 by 300 in Crop is selected and the user drags its bottom right handle 200 pixels left and 150 pixels up
- **THEN** the box is 200 by 150, and the picture stays where it was on the board

### Requirement: Escape during a drag while cropping
While an image is cropped, Escape during a drag SHALL give up only that drag (see `giving-up`); what was dragged before SHALL stay and
cropping SHALL go on.

#### Scenario: Give up a drag while cropping
- **WHEN** the user moves the picture, moves it again and presses Escape before letting go, and then presses Escape once more
- **THEN** the picture is where the first drag put it, and cropping ends with the second Escape

### Requirement: A rotated image
Fill, Fit and Crop SHALL apply within the image's box before it is turned, and the picture SHALL turn with the box. Cropping
SHALL work on an image at any angle: the whole picture shows at that angle, a drag moves the picture with the
pointer, and a drag on its corner scales it along its own sides.

#### Scenario: Crop a rotated image
- **WHEN** an image in Crop is turned by 90° and the user moves its picture 30 down while cropping
- **THEN** the picture is 30 further down on the board, and the box is where it was

#### Scenario: The mode of a rotated image
- **WHEN** the user turns an image by 90° and chooses Fit
- **THEN** the whole picture shows on its side
