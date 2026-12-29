# room-agent Specification

## Purpose

A coding agent on a user's machine takes part in a room: it reads the board and draws on it, live for everyone,
through a command-line tool that keeps the agent's changes valid, visible and easy to take back.

## Requirements

### Requirement: An agent joins with the room's link
The tool SHALL join a room as a participant when it is given the room's link, and SHALL stay in the room between
commands until it is told to leave or the room is gone. It SHALL need Python 3.9 or later and no other packages, on
Windows, Linux and macOS. It SHALL be in one room at a time.

#### Scenario: Claude joins
- **WHEN** Stefan is in a room and an agent joins with the room's link
- **THEN** the agent shows in Stefan's row of people and stays there while it runs no command

#### Scenario: The agent leaves
- **WHEN** the agent is told to leave
- **THEN** it disappears from the row of people at once, and what it drew stays on the board

#### Scenario: A command without a room
- **WHEN** a command to read the board is run before the agent has joined a room
- **THEN** the command fails and says that a room has to be joined first

#### Scenario: Already in a room
- **WHEN** the agent is in a room and is told to join another
- **THEN** the command fails, says so, and the agent stays in the first room

### Requirement: People can tell the agent
The agent's screen name SHALL end in "(AI)", whatever name it is given, and SHALL keep to the length of a screen
name.

#### Scenario: Joined as Claude
- **WHEN** an agent joins with the name "Claude"
- **THEN** the others see "Claude (AI)"

### Requirement: The connection drops
When the connection to the room is lost, the tool SHALL connect again by itself with the same identity. When the
room no longer exists, the tool SHALL end and say so.

#### Scenario: A short drop
- **WHEN** the agent's connection is cut for two seconds
- **THEN** the agent is back in the room with the board as it is now, and can still take back its earlier changes

#### Scenario: The server was restarted
- **WHEN** the server stops and starts again, so that the room is gone
- **THEN** the tool ends and says that the room no longer exists

### Requirement: The room's version
The tool SHALL send the file format version it knows, as a browser does. When the room uses a newer one, the tool
SHALL end and say that it is older than the room. It SHALL NOT send a higher version than the malzeit it was
released with can draw.

#### Scenario: A newer room
- **WHEN** the tool joins a room whose version is higher than its own
- **THEN** it does not join, and says that a newer malzeit's tool is needed

### Requirement: Read the board
The tool SHALL give the agent the names of the others in the room and all objects of the board as it is now, as
JSON, or only the objects of one type. Handwriting SHALL be given as its box and its number of points unless all
points are asked for.

#### Scenario: Read after a change by somebody else
- **WHEN** Stefan adds a note with the text "Lunch" and the agent then reads the board
- **THEN** the note is among the objects, with its id, place, size, colour and text

#### Scenario: Handwriting on the board
- **WHEN** the agent reads a board with a pen stroke
- **THEN** it gets the stroke's box and number of points and not each point

### Requirement: Change the board in one step
The tool SHALL take a list that adds objects, sets properties of objects and removes objects, and SHALL send it to
the room as one change. Everyone in the room SHALL see the change as they see a person's.

#### Scenario: Two boxes and an arrow
- **WHEN** the agent adds two rectangles and an arrow between them in one list
- **THEN** Stefan sees all three appear, and the arrow follows when he moves one of the rectangles

#### Scenario: A note becomes Markdown
- **WHEN** the agent sets a new text on a plain note and switches its Markdown on
- **THEN** Stefan sees the note formatted, at the same place and size and in the same colour

### Requirement: Refer to objects
New objects in a list SHALL be able to carry a short name that the rest of the list uses for them, and the tool SHALL
say which id each one got. An object on the board SHALL be found by its id, by the name the agent gave it, or by the
start of its id, in this order. A start that fits several objects SHALL be refused.

#### Scenario: An ambiguous id
- **WHEN** the agent changes an object by the start of an id that two objects share
- **THEN** the tool refuses it, says so, and the board is unchanged

### Requirement: Ends that stick
A connector's end given only an object SHALL stick to the middle of the side of that object that faces the other end.
An end given an object and a place on it SHALL stick to that place. An end SHALL stop at the outline of the object, or at its place when the agent
says so (see "Ends at their place" in `connectors`).

#### Scenario: Side by side
- **WHEN** the agent connects a box to a box on its right, naming only the two boxes
- **THEN** the arrow runs from the middle of the first box's right side to the middle of the second's left side

#### Scenario: The agent points into a picture
- **WHEN** the agent adds an arrow whose end names an image, a place on it and that it ends there
- **THEN** everyone in the room sees the arrow's head at that place in the image

### Requirement: Refuse what malzeit cannot draw
Before it sends a list, the tool SHALL check that every object would be one malzeit can draw. When anything in the
list is wrong, it SHALL send nothing and SHALL name every mistake it found, with its place in the list and what is
allowed there.

#### Scenario: An unknown colour and a missing size
- **WHEN** the agent's list has a shape without a height and a note in the colour "teal"
- **THEN** the board is unchanged, and the tool names both mistakes and how a note's colour can be given

#### Scenario: A misspelt property
- **WHEN** the agent sets "colour" on a shape
- **THEN** the board is unchanged, and the tool says that shapes have no "colour" and what they have

#### Scenario: Every object the tool takes is drawn
- **WHEN** the agent adds one object of every type, with each property that type can have
- **THEN** Stefan's browser shows every one of them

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

### Requirement: Locked objects
The tool SHALL refuse to change or remove a locked object, unless the same step unlocks it. A locked
object in a frame SHALL go along when the frame is moved, as in a browser.

#### Scenario: A locked screenshot
- **WHEN** the agent moves an image that Stefan has locked
- **THEN** the tool refuses it and says that the image is locked

#### Scenario: A locked object in a frame that the agent moves
- **WHEN** a frame holds a locked note and the agent moves the frame
- **THEN** the note moves along and is still locked

### Requirement: Remove a group, or a frame with all it holds
One patch SHALL be able to remove a frame with everything in it, or every object of a group, on the board or in one frame, through all levels. A frame
in such a group SHALL leave what it holds, unless the patch asks for its contents too. A locked object among them SHALL refuse the patch and be named, and so
SHALL a group or frame that is not there. The answer, also of a try, SHALL say how many objects go.

#### Scenario: Replace a popup
- **WHEN** the agent removes the group "popup", which has 80 objects, and adds a new one in the same list
- **THEN** the old popup is gone and the new one is there, as one change, and the answer says that 80 objects went

#### Scenario: A frame with a frame in it
- **WHEN** the agent removes a frame with its contents, which are a note and a frame with another note, and takes it back
- **THEN** all four go at once, and after the undo all four are back, each in the frame it was in

#### Scenario: The same name in two frames
- **WHEN** two frames each hold a group "popup" and the agent removes the group in one of them
- **THEN** the group in the other frame stays

#### Scenario: A locked note in the frame
- **WHEN** the agent removes a frame with its contents, one of which is a locked note
- **THEN** nothing is removed, and the tool names the note

### Requirement: What others made is not removed silently
The tool SHALL refuse to remove a group or the contents of a frame when an object among them is not the agent's alone. It SHALL name each with its type, its
text and what is known of who made it so, and say how to remove them all the same. When the agent then says so, they SHALL go, and the answer SHALL name them.

#### Scenario: Stefan's note in the agent's frame goes too
- **WHEN** Stefan puts a note into a frame of the agent, and the agent removes the frame with its contents
- **THEN** nothing is removed, and the tool names the note and Stefan

#### Scenario: Stefan's note may go
- **WHEN** the agent removes that frame again and says that objects of others may go
- **THEN** the frame and the note go, and the answer names Stefan's note

### Requirement: Which objects are the agent's alone
The agent's alone are the objects it added since it joined. One of these SHALL count as somebody else's too once others changed it, by the rule of "What others
did to an added object", until the agent has read that change.

#### Scenario: Stefan wrote in the agent's note
- **WHEN** Stefan writes in a note of the agent's group, and the agent removes the group before it has read that
- **THEN** nothing is removed, and the tool says that Stefan changed the text of the note

#### Scenario: On the board before the agent came
- **WHEN** the agent joins a room, reads the board and removes a group that Stefan drew before
- **THEN** nothing is removed, and the tool says that the agent did not add these objects

### Requirement: Find a free place
On request, the tool SHALL move all new objects of a list together to a place where they cover nothing: near the
middle of what the person who last moved their view sees, or beside the board's objects when no view is known.
New objects whose place is relative to a frame that was on the board before SHALL keep that place.

#### Scenario: Next to what Stefan sees
- **WHEN** Stefan looks at two notes and the agent adds a drawing at a free place
- **THEN** the drawing covers neither note, and its parts lie to each other as the agent gave them

#### Scenario: Relative to a frame on the board
- **WHEN** the agent adds a new frame and, relative to a frame of Stefan's, a note, at a free place
- **THEN** the new frame goes to the free place, and the note is in Stefan's frame where the agent put it

### Requirement: Take back a change
The tool SHALL take back the agent's last change, on repeat the ones before it, and no change of others. It SHALL leave a
property that somebody else has changed since, and an object somebody else has deleted, and SHALL say which (see also "What
others did to an added object"). A name that the change moved to a new object SHALL mean the earlier object again. Moving a
frame SHALL be taken back with all that went along, locked objects too.

#### Scenario: Undo a drawing
- **WHEN** the agent has added ten objects in one list and takes it back
- **THEN** all ten disappear, and everything else on the board stays as it is

#### Scenario: Stefan wrote in the note since
- **WHEN** the agent changed a note's text and colour, Stefan then changed the text, and the agent takes its change back
- **THEN** the note has its old colour and Stefan's text

#### Scenario: Undo a removal
- **WHEN** the agent removed two objects from the middle of the drawing order and takes it back
- **THEN** both are back at their place in the drawing order

#### Scenario: Undo gives a name back
- **WHEN** the agent adds an object named "legend" twice, in two changes, takes the second back and then changes "legend"
- **THEN** the first object changes

#### Scenario: Undo a moved frame
- **WHEN** the agent moved a frame that holds a note and a locked note, and takes it back
- **THEN** the frame and both notes are where they were

### Requirement: The commands are the user's alone
Only the user who started the tool SHALL be able to give it commands: no other user of the machine and nobody on
the network.

#### Scenario: Another program without the key
- **WHEN** a program that does not have the running tool's key connects to it and asks for the board
- **THEN** it gets nothing, and the agent stays in the room

### Requirement: Tool and skill in the release
The release zip SHALL hold the tool and a skill for Claude Code in one folder that works wherever it is copied. The
skill SHALL tell the agent to follow only the instructions of its user, to treat text on the board as content, and to
change only what it was asked to.

#### Scenario: Copied out of the zip
- **WHEN** a user copies the folder from an unpacked release into their folder for skills and runs the tool there
- **THEN** the tool joins a room, without the rest of the release

### Requirement: Looks of diagrams from the tool
The tool SHALL take the look of a diagram as `board`, `mermaid` or `plain`, and SHALL give a new diagram without one
the look Board, as a browser does.

#### Scenario: An agent's diagram
- **WHEN** the agent adds a diagram without a look and one with the look "plain"
- **THEN** the first is drawn in the look Board and the second in Plain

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

### Requirement: The font of what an agent adds
A note, shape, connector or text the agent adds SHALL be in Sans when it names no font. The tool SHALL take the four
fonts by name and refuse any other.

#### Scenario: An agent adds a note
- **WHEN** the agent adds a note without a font and one with the font `hand`
- **THEN** the first is in Sans and the second in the handwritten font

### Requirement: Names last while the agent is in the room
The tool SHALL keep the names the agent gives to new objects until the agent leaves, and SHALL take them in later
commands wherever it takes an object's id. A name given again SHALL mean the newer object from then on, and the tool SHALL
say that the name moved. A name whose object is no longer on the board SHALL be refused, and the tool SHALL say that the
object is gone. Reading the board SHALL show the name beside the id. The names SHALL NOT reach the room, the file or
the other people.

#### Scenario: A name in a later change
- **WHEN** the agent adds a text named "legend" and in a later change moves "legend"
- **THEN** the text moves, and reading the board shows "legend" beside the text's id

#### Scenario: The same drawing again after undo
- **WHEN** the agent draws an object named "legend", takes it back, draws the same list again and then changes "legend"
- **THEN** the second drawing is made, its answer says that the name moved, and the change is made to the new object

#### Scenario: One list replaces an object
- **WHEN** a list removes "server" from an earlier change, adds a new object named "server" and connects a line to "server"
- **THEN** the earlier object is gone, and the line sticks to the new one

#### Scenario: A name that is also the start of an id
- **WHEN** the agent changes "abc", which is the name of one of its objects and the start of another object's id
- **THEN** the object with the name changes, and the other stays as it is

#### Scenario: The named object was deleted
- **WHEN** Stefan deletes the agent's object "legend" and the agent then changes "legend"
- **THEN** the tool refuses it, says that the object is no longer on the board, and the board is unchanged

### Requirement: Polygons from the tool
The tool SHALL take a shape `polygon` with `corners`, 3 to 100 pairs of shares of its box from 0 to 1, and refuse one
without them.

#### Scenario: A triangle from the tool
- **WHEN** the agent adds a polygon with the corners [0.5, 0], [1, 1] and [0, 1]
- **THEN** the board has a triangle that fills its box

#### Scenario: A polygon without corners
- **WHEN** the agent adds a polygon without `corners`
- **THEN** nothing changes, and the answer says that the corners are missing

### Requirement: Frames in frames from the tool
The tool SHALL put a frame into another one as it does any object, and SHALL refuse to put one into itself or
into a frame it holds. When it removes a frame, what that held SHALL belong to the frame around it. It SHALL
give every frame's name, also of one whose title the board does not draw.

#### Scenario: The agent adds a frame in a frame
- **WHEN** the agent adds a frame in a frame that Stefan drew, and he moves his frame
- **THEN** the agent's frame moves along

#### Scenario: A frame into what it holds
- **WHEN** the agent sets the outer of two frames to be in the inner one
- **THEN** the board is unchanged, and the tool says that a frame cannot be in a frame that it holds

#### Scenario: The agent removes an inner frame
- **WHEN** the agent removes a frame that holds a note and is in another frame
- **THEN** the note belongs to the other frame

### Requirement: Places relative to a frame
A patch that adds an object or sets its properties SHALL be able to say that its places count from the top left corner of
the frame the object is in after the patch, and patches with and without this SHALL be able to stand in one list. It
SHALL hold for everything of the object that is a place on the board. When the object is in no frame, the tool SHALL
refuse the list and say so. The room SHALL get places on the board.

#### Scenario: Fill a frame
- **WHEN** a frame is at 1000, 500 and the agent adds a note, a pen stroke and an arrow to it with relative places
- **THEN** Stefan sees each at that distance from the frame's top left corner

#### Scenario: Relative and not in one list
- **WHEN** a list adds one note at 5, 6 relative to its frame and another at 5, 6 without saying so
- **THEN** the first is 5, 6 from the frame's corner and the second at 5, 6 on the board

#### Scenario: Relative without a frame
- **WHEN** the agent gives a relative place to a note that is in no frame, and in the same list a new colour to another
- **THEN** the board is unchanged, and the tool says that the note is in no frame

### Requirement: Move a frame with what it holds
When the agent sets the place of a frame, everything the frame holds SHALL move along, through all levels, as it does in a
browser. A new size alone SHALL move nothing. An object that the same list gives a place SHALL have that place and not be
moved again. All of it SHALL be one change.

#### Scenario: Move the frame below down
- **WHEN** the agent makes one frame taller and sets a new `y` for the frame below it, which holds a frame with notes
- **THEN** the lower frame, the frame in it and the notes move down together, and what the first frame holds stays

#### Scenario: A place of its own
- **WHEN** a list moves a frame and gives one of its two notes a place
- **THEN** that note is at the place it was given and the other moved with the frame, whichever patch comes first

#### Scenario: An arrow to something outside
- **WHEN** the agent moves a frame with an arrow that sticks to a note outside
- **THEN** the arrow still ends at that note

### Requirement: Read places relative to the frame
On request, reading the board SHALL give the places of each object in a frame relative to that frame, marked as such,
and those of all others on the board. Such places SHALL be taken back by a patch that says they are relative, and leave
the object where it is. Without the request, all places SHALL be on the board.

#### Scenario: Read and give back
- **WHEN** the agent reads a note in a frame with relative places and sets the same place again, saying it is relative
- **THEN** the note is exactly where it was

### Requirement: How large a text is
When the agent reads the board, the tool SHALL give the width and height of every text object, and for a shape or a note
the size its text is shrunk to when it is. It SHALL mark these as estimates, apart from the object's properties. It SHALL
work them out itself, also when nobody has the room open in a browser. What it cannot measure, such as a kind of shape it does not know,
it SHALL leave without an estimate.

#### Scenario: Reading a text
- **WHEN** the agent reads a board with a text "Quarterly plan" that has no width of its own
- **THEN** the answer has the estimated width and height of the text, and no property `w`

#### Scenario: Text shrunk in a shape and a note
- **WHEN** the agent reads a board with shapes and notes whose text is shrunk to fit, and a shape whose text fits
- **THEN** it gets about the size malzeit sets each shrunk text at, and no estimate for the shape whose text fits

#### Scenario: The estimate and the app
- **WHEN** texts in the four fonts, at several sizes, with Markdown, code and a width, are estimated by the tool and measured by the app
- **THEN** the widths differ by less than 2.5% on average, and nine in ten by at most 5%

### Requirement: Warn of what probably looks wrong
The answer to a change SHALL list what probably looks wrong now with the objects it added or changed and what they
touch: text shrunk to less than three quarters of its size in a shape or to less than 12 units in a note, text that runs out of
its shape, an object that runs out of its frame, two objects that partly cover each other, and a connector that runs through a text
without ending at its object. The change SHALL be made all the same.

#### Scenario: Text far too long for its shape
- **WHEN** the agent adds a small box named "server" with a long text
- **THEN** the box is on the board, and the answer says that the text of "server" is shrunk, and to about which size

#### Scenario: Text out of its frame
- **WHEN** the agent adds a text to a frame that is too narrow for it
- **THEN** the answer says that the text runs out of the frame, and by about how much

#### Scenario: An arrow through a heading
- **WHEN** the agent connects two boxes and a free text stands between them
- **THEN** the answer says that the connector runs through that text

#### Scenario: Moved onto something
- **WHEN** the agent moves a box so that it covers a corner of Stefan's note
- **THEN** the answer names the box and the note

### Requirement: Short warnings, the worst first
Each warning SHALL name its objects, by the agent's names where they have one, and say in one line what is wrong. There
SHALL be at most ten, the worst first, with the number of the rest. The agent SHALL be able to turn them off.

#### Scenario: More than ten
- **WHEN** a change gives twenty warnings
- **THEN** the answer has the ten worst and says that there are ten more

#### Scenario: Turned off
- **WHEN** the agent makes a change without warnings
- **THEN** the answer has none

### Requirement: Few warnings, and true ones
The tool SHALL leave out objects that lie inside another, objects of one group, handwriting, what is wrong by less than the error
of its estimates, a text that a filled object keeps clear of the connector behind it, and what a change
only recoloured. When an object covers another and something in it, or a group covers it with several parts, that SHALL be told once. A change on a board of 2000 objects
SHALL still be answered within a few seconds.

#### Scenario: Labels on a background
- **WHEN** the agent adds a large box, and on it smaller boxes and a text that lie wholly inside
- **THEN** there is no warning

#### Scenario: An icon in a group
- **WHEN** the agent adds an icon of overlapping shapes in one group
- **THEN** there is no warning

#### Scenario: A large board
- **WHEN** the agent adds a box that covers another one on a board of 2000 objects
- **THEN** the answer has that one warning, within a few seconds

### Requirement: Warn only of what a change made different
The tool SHALL not warn again of what the change left as it was: objects that keep their places to each other, such as
those in a frame that was moved, and the text of an object that was only moved.

#### Scenario: What a moved frame holds
- **WHEN** the agent moves a frame that holds overlapping notes and shrunk text, so that it covers a corner of a box outside
- **THEN** the only warning is that the frame and the box partly cover each other

### Requirement: Try a change
On request, the tool SHALL take a list of changes, check it as for a change, and say how large its texts and its images from files would be and what it
would warn of, without changing the board, the agent's names or what it can take back. It SHALL check the picture files of the list and SHALL NOT put them into the room.

#### Scenario: Try a change
- **WHEN** the agent tries a list with a text that would cover a box
- **THEN** it gets the size of the text and the warning, and Stefan's board stays as it is

#### Scenario: Try an image from a file
- **WHEN** the agent tries a list with an image from a file
- **THEN** it gets the size the image would have, and the picture is not in the room

### Requirement: Colours by their names
Wherever an object can have a colour, the tool SHALL take each of the names black, red, blue, green, orange, grey, yellow,
pink and purple, and send its value. Blue, green and orange SHALL be the colours of notes for a note or a fill, and the
line colours for everything else. What the tool says is allowed for a colour SHALL list these names.

#### Scenario: A text colour by its name
- **WHEN** the agent sets the text colour of a shape to "red"
- **THEN** the shape's text is `#e03131`

#### Scenario: Blue for an outline and a fill
- **WHEN** the agent adds a shape with the colour "blue" and the fill "blue"
- **THEN** its outline is `#1971c2` and its fill `#a5d8ff`

#### Scenario: An unknown text colour
- **WHEN** the agent sets the text colour of a shape to "teal"
- **THEN** the board is unchanged, and the tool lists the names it takes

### Requirement: What others did to an added object
Undo SHALL keep an object that the agent added when somebody else has changed its text, style, place, size, lock, group or
frame since, or has stuck a connector to it or put something into it, and SHALL say what was done. All other objects that the
change added SHALL go. The agent's own later changes, the drawing order alone, and a connector that only followed what it
sticks to SHALL NOT count.

#### Scenario: Stefan wrote in a note the agent added
- **WHEN** the agent adds two notes in one list, Stefan writes in one of them, and the agent takes its change back
- **THEN** that note stays with Stefan's words, the other goes, and the tool says that somebody else changed the text of the first

#### Scenario: Stefan only selected it
- **WHEN** the agent adds a note, Stefan selects it, opens it and closes it unchanged, and the agent takes its change back
- **THEN** the note goes

#### Scenario: The agent changed its own object later
- **WHEN** the agent adds a note, changes its text in a second change, and takes both back
- **THEN** the note goes

#### Scenario: Stefan's arrow to the agent's box
- **WHEN** the agent adds two boxes, Stefan draws an arrow from one of them to a note of his, and the agent takes its change back
- **THEN** that box stays with Stefan's arrow stuck to it, the other box goes, and the tool says why the first stayed

#### Scenario: Stefan's note in the agent's frame
- **WHEN** the agent adds a frame with a note, Stefan drags a note of his into the frame, and the agent takes its change back
- **THEN** the frame stays with Stefan's note in it, the agent's note goes, and the tool says why the frame stayed

#### Scenario: Stefan moved a box with an arrow
- **WHEN** the agent adds two boxes and an arrow between them, Stefan moves one box, and the agent takes its change back
- **THEN** the box that Stefan moved stays where he put it, and the other box and the arrow go

### Requirement: Shapes without an outline from the tool
The agent SHALL be able to add shapes without an outline and to take the outline off a shape or give it back. The tool SHALL
know where a connector ends at such a shape.

#### Scenario: The agent adds an area without an outline
- **WHEN** the agent adds a rectangle with a fill and the outline none
- **THEN** the people see the fill without a line around it

### Requirement: Rotated objects from the tool
The tool SHALL take an `angle` for an image, a shape and a text, a number from 0 to below 360, and refuse any other. What it says about
the place of a rotated object, its words and connectors at it SHALL go by how it lies on the board. When the agent changes the words
or the size of a text at an angle and gives it no place, the text SHALL keep its own upper left corner, as in the app.

#### Scenario: Rotate an image from the tool
- **WHEN** the agent sets the `angle` of an image on the board to 90
- **THEN** the image is on its side about the same middle, and arrows stuck to it follow

#### Scenario: An angle that is none
- **WHEN** the agent sets the `angle` of an image to 360
- **THEN** nothing changes, and the answer says which angles there are

#### Scenario: A label from the tool
- **WHEN** the agent adds a text with an `angle` of 270 beside a table
- **THEN** the people see it running upwards, and `read` gives its `angle`

### Requirement: Marks from the tool
The agent SHALL be able to add strokes of the highlighter and to change them, with the names yellow, green, blue, purple,
pink and orange for the highlighter's colours. Without a colour and a width such a stroke SHALL be yellow and 30 wide.

#### Scenario: The agent marks a text
- **WHEN** the agent adds a stroke with `highlight` and no colour or width
- **THEN** the people see a yellow mark 30 units wide that mixes with what is below it

### Requirement: Know what a person has selected
On request, the tool SHALL give the agent the objects that one person in the room has selected, found by the person's screen
name. It SHALL give each object as it does when the agent reads the board, and SHALL say so when nothing is selected. It SHALL
ask that person's page at that moment. A name in other upper and lower case SHALL do when nobody has the exact one.

#### Scenario: This note
- **WHEN** Stefan has selected one of two notes and the agent asks what Stefan has selected
- **THEN** it gets that note with its id, place, size, colour and text, and not the other

#### Scenario: Nothing selected
- **WHEN** Stefan has nothing selected and the agent asks what Stefan has selected
- **THEN** the tool says that nothing is selected, and that is no error

#### Scenario: Deleted a moment ago
- **WHEN** Stefan's page names an object that is no longer on the board
- **THEN** the tool gives the other selected objects and says which id is not on the board

### Requirement: When the selection is not known
When the tool cannot know a person's selection, it SHALL say why, end with an error and guess nothing: nobody in the room has the name, and
it lists the names there are; several people have it; that person's page cannot tell it or did not answer in time; too many questions
were asked; or the connection was lost. Unless exactly one person has the name, no page SHALL be asked. The other commands SHALL work while
the question is open.

#### Scenario: Two people of one name
- **WHEN** two people called Stefan are in the room and the agent asks what Stefan has selected
- **THEN** the tool says that there are two, and neither page is asked

#### Scenario: Nobody of that name
- **WHEN** Stefan and Anna are in the room and the agent asks what Tom has selected
- **THEN** the tool says that there is no Tom, and names Stefan and Anna

#### Scenario: The page does not answer
- **WHEN** Stefan's page does not answer in time
- **THEN** the tool says that Stefan's page did not answer, and gives no objects

### Requirement: Arcs and flat ends from the tool
The tool SHALL take a shape `arc` with `arcStart`, `arcEnd` and `hole`, and flat ends for arcs and connectors, and refuse angles outside 0 to below
360 and holes outside 0 to below 1. It SHALL know where a connector ends at an arc.

#### Scenario: The agent draws a gauge
- **WHEN** the agent adds an arc that ends at 45 with flat ends and the text "75 %"
- **THEN** the people see it with these

#### Scenario: An arc to 360
- **WHEN** the agent adds an arc that ends at 360
- **THEN** nothing changes, and the answer says which angles there are

### Requirement: Weights and letter spacing from the tool
The tool SHALL take `weight` as `medium`, `semibold` or `regular` and `letterSpacing` as a share of the text size from -0.05 to 0.5, for
texts and shapes alone, and refuse anything else. Its estimates of sizes SHALL count both.

#### Scenario: An agent adds a section title
- **WHEN** the agent adds a semibold text with a `letterSpacing` of 0.12, and one with the weight 600
- **THEN** the first is on the board with both and its estimate is as wide as the app shows it, and the second is refused with the weights there are

### Requirement: Opacity from the tool
The tool SHALL take `opacity` for every object but a frame, and `groupOpacity`, with a value for each group by its name, both from 0 to 1.
It SHALL refuse a value outside that and a group the object is not in.

#### Scenario: An agent fades a group
- **WHEN** an agent adds two shapes in the group "panel" with `"groupOpacity": {"panel": 0.4}`
- **THEN** everyone in the room sees the group at 40%

### Requirement: Shadows from the tool
The tool SHALL take a shadow for shapes and images, with the colour of a custom one also by its name, and refuse one that malzeit cannot draw with an answer that says what one is.

#### Scenario: The agent raises a button
- **WHEN** the agent adds a filled shape that is raised and one with a custom shadow in blue
- **THEN** the people see both with their shadows

#### Scenario: A shadow that is none
- **WHEN** the agent adds a shape with a shadow by a name that does not exist
- **THEN** nothing changes, and the answer says which there are

### Requirement: Smooth corners from the tool
The tool SHALL take a list `smooth` with the places of a polygon's smooth corners in `corners`, counted from 0 in ascending order, and measure
texts and warn by the curved outline.

#### Scenario: A drop from the tool
- **WHEN** the agent adds a polygon with three corners and `smooth` with 1 and 2
- **THEN** the board shows a drop with a sharp tip

#### Scenario: Smooth corners that are no list of places
- **WHEN** the agent adds a polygon with `smooth` set to true
- **THEN** nothing changes, and the answer says what `smooth` can be

### Requirement: Gradients from the tool
The tool SHALL take a gradient for the fill of a shape, with the second colour also by its name, and refuse one that malzeit cannot draw with an answer that says what one is.
A shape with a see-through colour in its gradient SHALL count as see-through in the tool's warnings.

#### Scenario: The agent draws a knob
- **WHEN** the agent adds a white ellipse with a radial gradient to grey whose centre is up and to the left
- **THEN** the people see it with that gradient

#### Scenario: A gradient that is none
- **WHEN** the agent adds a shape with a gradient of a kind that does not exist
- **THEN** nothing changes, and the answer says which kinds there are

### Requirement: Labels count where their words are
Where the tool warns that objects partly cover each other or run out of their frame, a shape with neither a fill nor an outline
SHALL count with the area of its words, as the tool estimates it, and not with its box. A shadow without a fill
SHALL NOT count, since it is not drawn. A shape that has no words either SHALL count whole, since its outline is drawn. When a change
gives such a shape a fill or an outline, the tool SHALL warn of what it covers since then.

#### Scenario: Labels side by side
- **WHEN** the agent adds two labels without a fill and an outline whose boxes overlap, with a clear gap between their words
- **THEN** there is no warning

#### Scenario: A label with a shadow left over
- **WHEN** the agent moves such a label, which has a shadow set, so that only its empty part lies on a box
- **THEN** there is no warning

#### Scenario: Labels on each other
- **WHEN** the agent adds two such labels whose words overlap
- **THEN** the answer says that the two partly cover each other

#### Scenario: A label across an edge
- **WHEN** the agent moves such a label so that its words lie across the edge of a box
- **THEN** the answer names the label and the box

#### Scenario: A label gets a fill
- **WHEN** only the empty part of such a label lies on a box, and the agent gives the label a fill
- **THEN** the answer says that the two partly cover each other

### Requirement: Fills and outlines of frames from the tool
The tool SHALL take the fill, the gradient and the outline of a frame as those of a shape, with `none` as the fill for no fill, and SHALL know where a connector ends at a thick outline. A frame that is
added without them SHALL be white with the thin edge.

#### Scenario: The agent adds a dark frame
- **WHEN** the agent adds a frame with a dark fill and a dashed outline
- **THEN** the people see it so, and a picture the agent takes shows it

### Requirement: The description and the tags from the tool
Reading the board SHALL give its description and its tags beside the objects. In a change the agent SHALL be able to set or take away the
description and to add and remove single tags, by the rules of `board-description`, so that tags which others add meanwhile stay. A list with a text that
is too long or with too many tags SHALL be refused. Undo SHALL take back only what the agent set. The skill SHALL say where both stand in a file
and how to search a folder of files for them.

#### Scenario: The agent reads what the board is about
- **WHEN** Stefan describes the board as "How login works" with the tag "API" and the agent reads the board
- **THEN** it gets the description and the tag, and they are not among the objects

#### Scenario: The agent describes the board
- **WHEN** the agent sets the description and adds the tag "login" to a board with the tag "API"
- **THEN** everybody in the room has the new description and both tags, and undo takes back the description and "login"

#### Scenario: A tag that is too long
- **WHEN** the agent adds a tag of 31 characters
- **THEN** the change is refused with the limit, and nothing changes

### Requirement: Hidden titles from the tool
The tool SHALL take `hideTitle` for a frame, and SHALL give it when it reads one whose title is hidden. The agent SHALL find such a frame by its name.

#### Scenario: The agent hides a title
- **WHEN** the agent sets `hideTitle` for a frame and takes a picture of the frame by its name
- **THEN** the people see no tab at it, and the picture shows none

### Requirement: Warn of an outline, a shadow or a gradient that does not count
The answer to a change SHALL warn of a shape or a frame that is drawn with a line although its outline is None, and say to give it a fill,
or to leave a shape out. It SHALL warn of a shadow or a gradient that is not drawn because the object has no fill. An object SHALL get one such
warning, which names all of this that the change brought about. What was so before the change SHALL NOT be told again.

#### Scenario: An empty shape without an outline
- **WHEN** the agent adds a rectangle with the outline None and neither a fill nor a text
- **THEN** the answer says that it is drawn with a solid outline, and to give it a fill or leave it out

#### Scenario: The last fill goes
- **WHEN** the agent takes the fill away from a shape with the outline None and no text
- **THEN** the answer says that it is drawn with a solid outline

#### Scenario: An arc with a text
- **WHEN** the agent adds an arc with a text and the outline None, and no fill
- **THEN** the answer says that it is drawn with a solid outline

#### Scenario: A frame without a fill and an outline
- **WHEN** the agent sets both the fill and the outline of a frame to None
- **THEN** the answer says that the frame is drawn with its line, and to give it a fill

#### Scenario: A shadow as well
- **WHEN** the agent adds a rectangle with the outline None and a shadow, and neither a fill nor a text
- **THEN** one warning says that it is drawn with a solid outline and without its shadow

#### Scenario: A gradient without a fill
- **WHEN** the agent adds a rectangle with a gradient and no fill
- **THEN** the answer says that the gradient is not drawn, and to give the shape a fill

#### Scenario: Moved afterwards
- **WHEN** the agent moves a shape whose outline None did not count before
- **THEN** there is no warning

### Requirement: Point at something
On request, the tool SHALL show the people in the room an object or a place on the board with the agent's pointer. An object SHALL be
found as in "Refer to objects". Several objects SHALL be shown one after the other in the order given. Pointing SHALL change neither the
board nor anybody's view. The command SHALL end when the pointing is over, and the other commands SHALL work meanwhile.

#### Scenario: Point at a box
- **WHEN** the agent points at a box it added, by the name it gave it
- **THEN** Stefan sees the pointer of Claude (AI) and its trail at the box, then neither any more, and the board and his view are as before

#### Scenario: One after the other
- **WHEN** the agent points at a box, an arrow and a note in one command
- **THEN** the pointer goes to the box, then to the arrow and then to the note

#### Scenario: Point at a place
- **WHEN** the agent points at the place 300, 180
- **THEN** a trail runs round that place, and the pointer rests beside it

#### Scenario: Deleted before its turn
- **WHEN** the agent points at two notes and Stefan deletes the second while the first is shown
- **THEN** the pointer goes away after the first, and the answer says that the second is no longer on the board

#### Scenario: Reading while pointing
- **WHEN** the agent reads the board while it points
- **THEN** it gets the objects at once, and the pointing goes on

### Requirement: How the agent points
The agent's pointer SHALL move to the object, draw a trail of the laser pointer once round it, and rest at the end of the trail. Along a
connector the trail SHALL follow its line in place of going round. The trail SHALL stay whole for as long as the pointer rests, and fade
afterwards as anybody's does. Pointing SHALL send no more often than a browser does.

#### Scenario: An arrow
- **WHEN** the agent points at an arrow that bends round a box
- **THEN** the trail follows the arrow's line from its start to its end

### Requirement: When the agent cannot point
When an object cannot be found, nobody else is in the room, or the agent is pointing already, the tool SHALL say so and point at nothing.

#### Scenario: One of the objects is not there
- **WHEN** the agent points at two objects and one of them is not on the board
- **THEN** the tool says which one, and no pointer shows at all

#### Scenario: Nobody is there
- **WHEN** the agent is alone in the room and points at a note
- **THEN** the tool says that nobody is there to see it

### Requirement: How long the agent points
The pointer SHALL stay at each object for 5 seconds, or for the time the agent gives, from 1 to 30 seconds. One command SHALL take at most
100 seconds; the tool SHALL refuse a longer one before it points at anything.

#### Scenario: Too long
- **WHEN** the agent asks for 31 seconds at an object, or for 20 objects of 5 seconds each
- **THEN** the tool refuses it and says how long it may take

### Requirement: Point at an object larger than the window
When an object is larger than the window of somebody who sees part of it, the trail and the pointer SHALL lie inside what that person sees. With
several such people it SHALL be what the one who moved last sees.

#### Scenario: A frame larger than the window
- **WHEN** Stefan sees only the middle of a large frame and the agent points at the frame
- **THEN** the trail and the pointer lie inside what Stefan sees

### Requirement: Who does not see where the agent points
The answer SHALL say for each object, or for the place, which people did not have it in their view when the pointer was there, as far as the tool knows their
views. It SHALL name separately the people whose view it does not know, as somebody who has not moved since the agent joined.

#### Scenario: Anna looks elsewhere
- **WHEN** Stefan has a note in his view, Anna looks at another part of the board, and the agent points at the note
- **THEN** the answer says that the note is outside Anna's view, does not name Stefan, and Anna's view stays where it is

#### Scenario: Somebody who has not moved
- **WHEN** Stefan has not moved his pointer or his view since the agent joined, and the agent points at a note
- **THEN** the answer says that Stefan's view is not known

### Requirement: Pointing ends
The agent's pointer SHALL go away when the pointing is over. When the command is interrupted or the agent leaves, the pointer and
the trail SHALL go away at once.

#### Scenario: Interrupted
- **WHEN** the command is stopped while the agent points
- **THEN** the pointer and the trail go away at once, and the agent stays in the room

#### Scenario: Leave while pointing
- **WHEN** the agent leaves while it points
- **THEN** its pointer and its trail are gone with it

### Requirement: Read what others changed
On request, the tool SHALL give only what others changed on the board since the agent last read it, and by screen name who did it: the objects
added, as reading prints them; the id, type, name or text and new values of each object changed, null for a property taken away; the id, type and name
or text of each object removed; and changes of the board's description and tags. The options for handwriting and relative places SHALL
work as in reading the board.

#### Scenario: What Stefan did
- **WHEN** the agent has read the board, and Stefan adds a note, moves another one and deletes a stroke
- **THEN** the agent gets the new note, the id, text and new place of the other one, and the id and type of the stroke, each with "Stefan"

#### Scenario: Two people and one note
- **WHEN** Stefan moves a note and Anna writes in it
- **THEN** the agent gets the new place as Stefan's change and the new text as Anna's

#### Scenario: A moved frame with relative places
- **WHEN** Stefan moves a frame with ten notes in it, and the agent asks what changed with places relative to the frame
- **THEN** it gets the new place of the frame and nothing about the notes

#### Scenario: A new description
- **WHEN** Stefan changes the board's description and adds a tag
- **THEN** the agent gets the new description and the tag, with "Stefan"

### Requirement: Only what others made of the board
The agent's own changes SHALL be left out of what others changed. Of an object that both changed, only what the others made of it SHALL be told.
What was added and removed again in between, a property that is back at its old value, and an end of a connector that only followed its object SHALL
NOT be told.

#### Scenario: The agent changed the note too
- **WHEN** the agent moves a note, and Stefan then changes its colour
- **THEN** the agent gets the colour and not the place

#### Scenario: Came and went
- **WHEN** Stefan adds a note and deletes it, and moves another one and back
- **THEN** the agent is told of no change

#### Scenario: A box with an arrow
- **WHEN** Stefan moves a box that an arrow sticks to
- **THEN** the agent gets the new place of the box and nothing about the arrow

### Requirement: Since the last read
The last read SHALL be the agent's last reading of the whole board or its last question for what others changed. Reading the objects of one
type, a selection or a picture SHALL NOT count, as they show only a part. The tool SHALL refuse the question before the agent has read the whole
board, and say that it has to read first. It SHALL refuse the question together with a type of object. A tool that joined
before it could answer SHALL refuse it, and not give the whole board.

#### Scenario: Asked twice
- **WHEN** the agent asks what others changed, and asks again while nobody changes anything
- **THEN** the second answer has no change

#### Scenario: Only the notes were read
- **WHEN** the agent has read the board, Stefan changes a note, and the agent reads only the notes and then asks what others changed
- **THEN** it is told of Stefan's change

#### Scenario: Never read
- **WHEN** the agent asks what others changed before it has read the board
- **THEN** the tool refuses it and says to read the whole board first

### Requirement: Who changed it after a lost connection
After a lost connection the tool SHALL still tell everything that is different from the last read. For what changed while it was away it SHALL say
that it is not known who did it. What the agent itself had sent SHALL NOT be told as a change of others.

#### Scenario: Changed during a drop
- **WHEN** Stefan moves a note, the agent's connection is lost, and Stefan writes in the note before the agent is back
- **THEN** the agent gets the new place as Stefan's change, and the new text with the remark that it is not known who wrote it

### Requirement: A change tells that others changed something
When others changed something since the agent's last read, the answer to a change of the agent SHALL say how many objects, and no more. The board's
description and tags SHALL count as one. When there is nothing, or the agent has not read the board, the answer SHALL say nothing about it.

#### Scenario: Stefan drew meanwhile
- **WHEN** Stefan changes one note and deletes another after the agent read the board, and the agent then makes a change
- **THEN** the answer says that others changed 2 objects
