# board-files Specification

## Purpose

Keeping a board for good and passing it on: saving it to a `.malzeit` file and opening such a
file again, with everything on it still editable.

## Requirements

### Requirement: Save to a file
Ctrl+S (Command+S on macOS) and Save in the menu (see `page-layout`) SHALL download the board as
a `.malzeit` file, also while a text or note is open, which is finished first. When the board has no description,
malzeit SHALL ask for one first (see `board-description`). The browser's own save-page action SHALL NOT run. Saving SHALL NOT change the
board, the view or the history otherwise.

#### Scenario: Save with the key
- **WHEN** the board has a rectangle and a note and the user presses Ctrl+S
- **THEN** a `.malzeit` file is downloaded that holds the rectangle and the note

#### Scenario: Save while writing
- **WHEN** the user is writing "API" in a new note and presses Ctrl+S
- **THEN** the note is finished, and the file holds it with the text "API"

### Requirement: What a file holds
A `.malzeit` file SHALL be JSON that holds a format version and every object on the board in
drawing order, with all its properties, including the ends of lines and arrows stuck to other
objects, the kind, fill, outline style and text of shapes, the pictures of its images, each
once, and its groups, locks and places in the drawing order. The points of a pen stroke SHALL be rounded to a tenth of a canvas unit and written as
compact text. It SHALL NOT hold the view, the selection or the history.

#### Scenario: Everything comes back
- **WHEN** the user saves a board with a stroke, a red thick line, an ellipse, a text, a pink note and an arrow stuck to the note, and opens the file again
- **THEN** the board has the same objects in the same order, and the arrow still sticks to the note

#### Scenario: Images come back
- **WHEN** the user saves a board with a pasted screenshot and a copy of that image, closes the page, and opens the file in another browser
- **THEN** both images show the screenshot, and the file holds the picture once

#### Scenario: Shapes come back
- **WHEN** the user saves a board with a dashed cylinder filled light grey holding "orders" in large text that grows, and opens the file again
- **THEN** the cylinder is back with the same fill, outline, text, text size and fit

#### Scenario: Strokes take little room
- **WHEN** the user saves a board of nine 4K screens full of handwriting, about 4,000 objects and 700,000 pen points
- **THEN** the file is smaller than 4 MB, and opened again it shows every stroke where it was

#### Scenario: Arranging comes back
- **WHEN** the user saves a board with a group, a locked note and a rectangle brought to the front, and opens the file again
- **THEN** the group is one, the note is locked, and the rectangle is in front

### Requirement: File name
A saved file SHALL take the board's name: the name given in the name field (see "Rename the
board" in `page-layout`), or else the name of the file that was last opened or saved on this
board, or, for a board never opened from a file, saved or named, `malzeit-` followed by the
local date and time, `YYYY-MM-DD-HHMM`, and `.malzeit`. Where the file goes and whether the
browser asks SHALL be left to the browser.

#### Scenario: New board
- **WHEN** the user saves a new board at 14:30 on 18 December 2026
- **THEN** the file is named `malzeit-2026-12-18-1430.malzeit`

#### Scenario: Opened board
- **WHEN** the user opens `architecture.malzeit`, changes it and saves
- **THEN** the file is named `architecture.malzeit`

#### Scenario: Saved again
- **WHEN** the user saved a new board at 00:04 and saves it again at 19:27
- **THEN** the second file is named like the first, `malzeit-2026-12-19-0004.malzeit`

### Requirement: Open a file
Ctrl+O (Command+O on macOS) and Open in the menu (see `page-layout`) SHALL let the user pick a
file; a `.malzeit` file dropped onto the canvas SHALL be opened as well, while a picture file
dropped onto the canvas SHALL become an image (see `images`). The opened board SHALL replace the
current one, with nothing selected. The browser's own open-file action SHALL NOT run.

#### Scenario: Open with the button
- **WHEN** the board has a stroke and the user opens a file that holds two notes
- **THEN** the board has the two notes and no stroke

#### Scenario: Drop a file
- **WHEN** the user drags a `.malzeit` file from the file manager onto the canvas
- **THEN** the board shows the file's objects

#### Scenario: Drop a picture
- **WHEN** the board has a stroke and the user drags a PNG file onto the canvas
- **THEN** the board has the stroke and an image of the PNG

#### Scenario: Open with Ctrl+O
- **WHEN** the user is writing a text on the board, presses Ctrl+O, agrees to replace the board and picks a file that holds two notes
- **THEN** the board has the two notes, and the browser's own open-file action did not run

### Requirement: Ask before unsaved changes are replaced
When the board has unsaved changes, opening a file SHALL first ask whether to replace them;
the board SHALL be replaced only if the user agrees. A board has unsaved changes when it was
changed after it was last saved or opened, or after the page was opened with an empty board.
An empty board SHALL be replaced without asking.

#### Scenario: Cancel
- **WHEN** the user draws a stroke, then opens a file and cancels the question
- **THEN** the stroke is still on the board and the file's objects are not

#### Scenario: Saved board
- **WHEN** the user draws a stroke, saves, and opens a file
- **THEN** the file's objects replace the stroke without a question

### Requirement: Files that cannot be opened
A file that is not a malzeit board, that a newer version of malzeit wrote, or that holds an
object malzeit cannot draw SHALL NOT be opened: a message SHALL say why, and the board SHALL
stay as it was.

#### Scenario: A picture
- **WHEN** the user opens a PNG file
- **THEN** a message says that the file is not a malzeit board, and the board is unchanged

#### Scenario: A newer format
- **WHEN** the user opens a file whose format version is higher than this malzeit knows
- **THEN** a message says that a newer malzeit wrote the file, and the board is unchanged

#### Scenario: An object malzeit cannot draw
- **WHEN** the user opens a `.malzeit` file that holds an object of a type malzeit does not know
- **THEN** a message says that the file holds something malzeit cannot draw, and the board is unchanged

### Requirement: The view after opening
After a file is opened, the view SHALL show all its objects, centred, at the zoom that fits
them into the canvas with a margin but not above 100%. An empty board SHALL be shown at 100%
around the origin.

#### Scenario: A small board
- **WHEN** the user opens a file with one note
- **THEN** the note is in the middle of the canvas at 100%

#### Scenario: A large board
- **WHEN** the user opens a file whose objects span four times the canvas's width
- **THEN** all objects are visible and the zoom is below 100%

### Requirement: The page title
The page title SHALL be the board's name, followed by "malzeit", or "malzeit" alone for a board
without a name. The name is the one typed into the name field, or that of the file last saved or
opened, without the extension (see "File name"). While the board has unsaved changes, the
title SHALL start with a mark.

#### Scenario: After a change
- **WHEN** the user opens `architecture.malzeit` and draws a stroke
- **THEN** the title shows "architecture" with the unsaved mark, and after Ctrl+S without it

### Requirement: Open a file in a room
In a room, opening a file SHALL always ask first whether to replace the board for everyone in
the room, also when the board has no unsaved changes; on agreement, the file's objects SHALL
replace the room's board on every board in the room. Saving in a room SHALL work as outside a
room and SHALL change nothing for the others. Whoever opened the file SHALL have no unsaved
changes until the board changes again, by them or by someone else; for the others the board
changed.

#### Scenario: Replace for everyone
- **WHEN** Anna and Stefan are in a room with a stroke, and Anna opens a file with two notes and agrees
- **THEN** both boards have the two notes and no stroke

#### Scenario: Cancel in a room
- **WHEN** Anna opens a file in a room and cancels the question
- **THEN** the room's board is unchanged on both boards

#### Scenario: Unsaved for the others only
- **WHEN** Anna and Stefan are in a room, and Anna opens `architecture.malzeit` and agrees
- **THEN** Anna's page title shows "architecture" without the unsaved mark, Stefan's has the mark, and Anna's gets it when Stefan draws a stroke

### Requirement: Start a new board
New board in the menu (see `page-layout`) SHALL replace the board with an empty one, outside a
room. When the board is not empty, malzeit SHALL first ask whether to start a new board, saying
that what is not saved to a file is lost, and SHALL start it only if the user agrees. The new
board SHALL have no name, no description and no tags, a new undo history, no unsaved changes, and the view at 100% with the
board's origin at the top left; the browser SHALL keep it in place of the old one.

#### Scenario: Start over
- **WHEN** the board has two notes and the name "architecture", and the user clicks "New board" and agrees
- **THEN** the board is empty, Ctrl+Z brings nothing back, and the next save is named after the date and time

#### Scenario: Cancel
- **WHEN** the board has a stroke and the user clicks "New board" and cancels the question
- **THEN** the stroke is still on the board

#### Scenario: After a reload
- **WHEN** the user starts a new board and reloads the page
- **THEN** the board is empty

#### Scenario: An empty board
- **WHEN** the board is empty and the user clicks "New board"
- **THEN** no question is asked

### Requirement: Every board in the newest format
A board SHALL be saved, copied and kept in the browser in the newest format version, whatever
it holds. A malzeit older than that format SHALL say that a newer malzeit wrote the file.

#### Scenario: Nothing new on the board
- **WHEN** the user saves a board with two notes and an arrow, and opens the file in malzeit 0.2.0
- **THEN** malzeit 0.2.0 says that a newer malzeit wrote the file

#### Scenario: Plain shapes
- **WHEN** the user saves a board with a rectangle and an ellipse, both without fill or text
- **THEN** the file holds them as shapes of those kinds, in the newest format

### Requirement: Files of older malzeit
Files saved by every older malzeit SHALL open with all their objects. Rectangles and ellipses of
malzeit 0.2.0 and older SHALL become shapes of those kinds without fill or text, the points of
strokes saved before format version 4 SHALL be rounded to a tenth of a canvas unit, and lines and
arrows saved before format version 5 SHALL become straight, solid connectors, a line without
heads and an arrow with an open arrow at its end, stuck to what they were stuck to.

#### Scenario: An old file
- **WHEN** the user opens a file saved by malzeit 0.2.0 with a rectangle, an ellipse and an image
- **THEN** the rectangle and the ellipse are shapes of those kinds without fill or text, and can be given a fill and text

#### Scenario: An old stroke
- **WHEN** the user opens a file saved by malzeit 0.1.0 with a stroke
- **THEN** the stroke is drawn where it was, its points rounded to a tenth of a canvas unit

#### Scenario: Old lines and arrows
- **WHEN** the user opens a file saved by malzeit 0.2.0 with a red line and an arrow stuck to a rectangle and an ellipse
- **THEN** the line is a red connector without heads, the arrow a connector with an open arrow at its end that still sticks to both shapes, and either can be given other heads, a line style and a route

### Requirement: Curves of older malzeit
A curved connector saved before format version 6 SHALL open as a curve through one control
point, the middle of its old bend.

#### Scenario: An old curve
- **WHEN** the user opens a file saved by malzeit 0.3.0 with a curved connector bent 50 pixels to one side
- **THEN** the connector is drawn as a curve through the point 50 pixels off the middle of its ends, and selecting it shows a control point there that can be dragged

### Requirement: Frames of older malzeit
A frame saved before format version 11 with a grid SHALL open with one grid of squares of that
size, black at 10% and visible; one saved without a grid SHALL open with none.

#### Scenario: An old frame with a grid
- **WHEN** the user opens a file of format version 10 with a frame that has a grid of 40
- **THEN** the frame has one visible grid, of squares of 40, black at 10%

### Requirement: Images of older malzeit
An image saved before format version 12 SHALL open in Fill. Its box has its picture's
proportions, so it SHALL look as it did.

#### Scenario: An old image
- **WHEN** the user opens a file of format version 10 with an image
- **THEN** the image is in Fill and shows its whole picture, as before

### Requirement: Corners in a file
A file SHALL hold the corner radius of each rectangle that has one: one number for all corners, or
four, top left first and clockwise, when they differ.

#### Scenario: Corners come back
- **WHEN** the user saves a board with a rectangle whose top right corner has a radius of 30 and the others none, and opens the file again
- **THEN** the rectangle has the same corners

### Requirement: Rounded boxes of older malzeit
A rounded box saved before format version 13 SHALL open as a rectangle with the radius it was
drawn with: a sixth of its shorter side, 24 at most, on all corners. It SHALL look as it did, and
its radius SHALL stay when it is resized. The same SHALL hold for a rounded box on the clipboard,
kept in the browser, or sent to a room by an older malzeit.

#### Scenario: An old rounded box
- **WHEN** the user opens a file saved by malzeit 0.6.0 with a rounded box 160 wide and 100 high
- **THEN** it is a rectangle with a radius of 16.67 on all corners, drawn as before, and the inspector shows it as a rounded box

### Requirement: Kept proportions in a file
A file SHALL hold, for each shape, image and note that keeps its proportions, that it does; the
ratio itself is the object's width and height. Objects that do not keep them SHALL hold nothing
for it.

#### Scenario: Kept proportions come back
- **WHEN** the user saves a board with a circle, a pasted screenshot and a note that keeps its proportions, and opens the file again
- **THEN** the three keep their proportions

### Requirement: Kept proportions of older malzeit
An image, shape or note saved without the setting, as by every malzeit before 0.7.0, SHALL open
without Keep proportions, so that it resizes as it did.

#### Scenario: An old image takes any proportions
- **WHEN** the user opens a file saved by malzeit 0.6.0 with an image
- **THEN** the image does not keep its proportions

### Requirement: Markdown of notes in a file
A file SHALL hold for each note whether it reads its text as Markdown. A note of a file saved
before format version 13 SHALL open with Markdown off and look as it did. The same SHALL hold for
a note on the clipboard, kept in the browser, or sent to a room by an older malzeit.

#### Scenario: Markdown comes back
- **WHEN** the user saves a board with a note with Markdown on and one with it off, and opens the file again
- **THEN** the first note shows its text formatted and the second as typed

#### Scenario: An old note
- **WHEN** the user opens a file saved by malzeit 0.6.0 with a note whose text is "**API**"
- **THEN** the note shows "**API**" centred, as before, and the inspector shows Plain pressed

### Requirement: Markdown and alignment of shapes and texts in a file
A file SHALL hold for each shape and text whether it reads its text as Markdown, and for each shape
whether its text is aligned left or right. Files are written in format version 22 or
higher from then on. Shapes and texts of a file saved before format version 14 SHALL
open with Markdown off, shapes with their text centred, and look as they did. The same SHALL hold on
the clipboard, in what the browser keeps, and in a room.

#### Scenario: Shape text comes back
- **WHEN** the user saves a board with a rectangle with Markdown on whose text is aligned left and a text with Markdown off, and opens the file again
- **THEN** the rectangle shows its text formatted and aligned left, and the text shows as typed

#### Scenario: An old shape and an old text
- **WHEN** the user opens a file saved by malzeit 0.7.0 with a diamond and a text whose texts are "**API**"
- **THEN** both show "**API**" as before, and the inspector shows Plain pressed for each

#### Scenario: Text aligned right comes back
- **WHEN** the user saves a board with a rectangle whose text is aligned right, and opens the file again
- **THEN** the text of the rectangle is aligned right

### Requirement: Connector texts in a file
A file SHALL hold for each connector its texts, where the one on the line lies, their size and whether
they are read as Markdown. Connectors of a file saved before format version 15 SHALL open without
texts and look as they did. The same SHALL hold on the clipboard, in what the browser keeps, and in a
room.

#### Scenario: Connector texts come back
- **WHEN** the user saves a board with an arrow with "1" at its start, a bold "reads" slid along its line and "n" at its end, all in large text, and opens the file again
- **THEN** the arrow shows the same texts at the same places in the same size

### Requirement: Meanings of shapes in a file
A file SHALL hold the meaning of each shape that has one. Shapes of a file saved before format version 16
SHALL open without a meaning and look as they did. The same SHALL hold on the clipboard, in what the
browser keeps, and in a room. A file with a meaning malzeit does not know SHALL NOT open.

#### Scenario: Meanings come back
- **WHEN** the user saves a board with a step, a decision and a person and opens the file again
- **THEN** each shows the same meaning when it is selected

#### Scenario: An old diamond
- **WHEN** the user opens a file saved by malzeit 0.7.0 with a diamond
- **THEN** the inspector shows the plain diamond as chosen

### Requirement: Further shapes in a file
A file with the further shapes of a flowchart SHALL open with the same shapes. Files are written in format
version 17 or higher from then on, so that a malzeit that cannot draw these shapes refuses the file as one of a
newer version.

#### Scenario: Further shapes come back
- **WHEN** the user saves a board with each of the eight further shapes and opens the file again
- **THEN** the board has the same shapes with the same text and fill

### Requirement: Ends at frames and crosses in a file
A file SHALL hold that an end of a connector sticks to a frame, and a cross as a head. The same SHALL hold on
the clipboard, in what the browser keeps, and in a room. Connectors of a file saved before format version 17
SHALL open as they were, stuck to no frame.

#### Scenario: An arrow at a frame comes back
- **WHEN** the user saves a board with an arrow stuck to a frame with a cross at its end, opens the file again and moves the frame
- **THEN** the arrow has its cross and its end moves with the frame

#### Scenario: Copy a frame with an arrow to it
- **WHEN** a frame holds a rectangle with an arrow from it to the frame's edge, and the user copies and pastes the frame
- **THEN** the pasted arrow sticks to the pasted rectangle and the pasted frame

### Requirement: Colours in a file
A file SHALL hold the colour of each object as `#rrggbb` or `#rrggbbaa`, and that of a frame's grid as
`#rrggbb` beside its opacity. Files saved before format version 17 hold only the colours malzeit offered
then and SHALL open unchanged. A malzeit that knows no higher version than 16 SHALL refuse the file, as any
file of a newer malzeit.

#### Scenario: Save and open free colours
- **WHEN** the user saves a board with a line in `#7048e880` and a note in `#5f3dc4`, starts a new board and opens the file
- **THEN** both have their colours again

### Requirement: The palette in a file
A file SHALL hold what the board's palette has other than malzeit's: the colours added, with their names and their
order, those taken out and those with another name. Opening a file SHALL bring its palette in place of the one
before, also in a room. A file without a palette, such as one of an older malzeit, SHALL open with malzeit's
colours. A board whose palette was changed SHALL NOT count as empty when another is about to take its place.

#### Scenario: The palette comes back
- **WHEN** the user adds `#7048e8` as "Brand", takes Red out, saves the board, starts a new board and opens the file
- **THEN** the palette has Brand and no Red

#### Scenario: Only the palette to lose
- **WHEN** the user adds Brand on an empty board and opens a file
- **THEN** malzeit asks whether to replace the unsaved changes

#### Scenario: A file without a palette
- **WHEN** the palette has Brand and the user opens a file saved by malzeit 0.10.0
- **THEN** the palette has malzeit's eighteen colours and no others

### Requirement: Say what a drop will do
While files are dragged over the page, a line beside the pointer SHALL say what a drop does: that a picture is
added there, that a board file replaces the board, in a room for everyone, or that malzeit cannot open such a
file. Which kinds get which line is in "Kinds of dragged files". While a board would be replaced, an edge SHALL
show around the window. Both SHALL go with the drop and when the files leave the window.

#### Scenario: Drag a picture over the board
- **WHEN** the user drags a PNG file over the board
- **THEN** the line says that the picture is added here, without an edge around the window

#### Scenario: Drag a board file over the board
- **WHEN** the board has a stroke and the user drags a `.malzeit` file over it and out of the window again
- **THEN** the line says that a board file replaces this board and the edge shows, and both are gone afterwards

#### Scenario: Drag a board file in a room
- **WHEN** the user is in a room and drags a `.malzeit` file over the board
- **THEN** the line says that a board file replaces the board for everyone in the room

### Requirement: Long lines of code in a file
A file SHALL hold that long lines of code are cut off, and so SHALL the clipboard, what the browser keeps, and
a room. In files saved before format version 18 they SHALL wrap.

#### Scenario: Cut off lines come back
- **WHEN** the user picks Cut off for a note with a code block, saves the board and opens the file again
- **THEN** the note's long lines of code are cut off

### Requirement: Fonts in a file
A file SHALL hold the font of its notes, shapes, connectors and texts by its name in malzeit and not the font itself,
and so SHALL the clipboard, what the browser keeps, and a room. Objects in files saved before format version 18
SHALL have none.

#### Scenario: A font comes back
- **WHEN** the user picks Handwritten for a note, saves the board and opens the file again
- **THEN** the note is in the handwritten font

### Requirement: Looks of diagrams in a file
From format version 18 a file SHALL hold the look of a diagram that is not Plain. Diagrams in files saved before it
have none and SHALL open as Plain, unchanged. A malzeit that knows no higher version than 17 SHALL refuse the file,
as any file of a newer malzeit.

#### Scenario: Save and open looks
- **WHEN** the user saves a board with a diagram in each look, starts a new board and opens the file
- **THEN** each diagram has its look and its size again

### Requirement: Ends at their place in a file
A file SHALL hold which ends of connectors are drawn at their place, and so SHALL the clipboard, what the browser keeps, and
a room. In files saved before format version 19 every stuck end SHALL stop at the outline, as it did.

#### Scenario: An arrow into a picture comes back
- **WHEN** the user draws an arrow to its place inside a rectangle, saves the board and opens the file again
- **THEN** the arrow is drawn to that place

### Requirement: Widths of texts in a file
A file SHALL hold the width of each text that has one, and so SHALL the clipboard, what the browser keeps, and a room.
Texts in files saved before format version 19 SHALL have none and look as they did. A malzeit that knows no higher
version than 18 SHALL refuse the file, as any file of a newer malzeit.

#### Scenario: A width comes back
- **WHEN** the user gives a text a width, saves the board, starts a new board and opens the file
- **THEN** the text has the same width and the same lines

#### Scenario: A width in a room
- **WHEN** Anna and Stefan are in a room and Anna drags the side of a text
- **THEN** Stefan's board shows the text with the same width

### Requirement: Polygons in a file
A file SHALL hold the corners of a polygon as shares of its box, and so SHALL the clipboard, what the browser keeps, and
a room. Files are written in format version 19 or higher from then on, so that a malzeit that cannot draw polygons
refuses the file as one of a newer version. Boards of version 18 and older SHALL open as they were.

#### Scenario: A polygon comes back
- **WHEN** the user saves a board with a filled polygon with text and opens the file again
- **THEN** the polygon has the same corners, fill and text

### Requirement: Overlapping frames of older malzeit
In a board saved before format version 19, frames SHALL stay apart where they lie on each other, and everything
SHALL be drawn in the order it had.

#### Scenario: An old board with a frame on a frame
- **WHEN** the user opens a file of format version 18 with a small frame on a large one, a rectangle behind a note in the small one, and moves the large frame
- **THEN** the board looks as it did, and the small frame stays where it was

### Requirement: Kinds of dragged files
Of every kind that is neither a board file nor a picture malzeit takes (see `images`), the line SHALL say that
malzeit cannot open it. Only where the browser does not tell the kind, or a board file can have it, as JSON, SHALL
the line name what happens to a board file and to a picture. A file with an ending the browser does not know, such as
`.malzeit`, SHALL count as a board file. Of several files without a picture, the first SHALL decide, as a drop opens that one.

#### Scenario: Drag a document over the board
- **WHEN** the user drags a `.txt` file over the board
- **THEN** the line says that malzeit cannot open this kind of file, without an edge around the window

#### Scenario: Drag a file that may be a board
- **WHEN** the board has a stroke and the user drags a `.json` file over it
- **THEN** the line says that a board file replaces this board and that a picture is added to it

### Requirement: Shapes without an outline in a file
That a shape has no outline SHALL be saved and come back, also from the clipboard, from the browser and in a room, together
with the colour and the width it keeps. Files are written in format version 20 or higher from then on, so that a malzeit
that knows no such shapes says that the file is from a newer version. Shapes in older files SHALL keep their outlines.

#### Scenario: A shape without an outline in a file
- **WHEN** the user saves a board with a filled shape without an outline and opens the file again
- **THEN** the shape has no outline, and with Solid it has the colour and width from before

### Requirement: Angles in a file
A file SHALL hold the angle of an image, a shape and a text that is rotated, and so SHALL the clipboard, what the browser keeps, and a room. Its position and
size SHALL be those before it was turned. Files are written in format version 20 or higher from then on. Boards of version 19 and older SHALL
open as they were.

#### Scenario: A rotated image comes back
- **WHEN** the user saves a board with an image at 30° and opens the file again
- **THEN** the image lies at 30° in the same place

#### Scenario: Rotated shapes and texts come back
- **WHEN** the user saves a board with a shape at 30° and a text at 270° and opens the file again
- **THEN** both lie at their angles in the same places

### Requirement: Arcs and flat ends in a file
The angles and the hole of an arc and the flat ends of arcs and connectors SHALL be saved and come back, also from the clipboard, from
the browser and in a room. Files are written in format version 20 or higher from then on. Lines in older files SHALL keep their round ends.

#### Scenario: A ring segment comes back
- **WHEN** the user saves a board with a ring segment and a line with flat ends and opens the file again
- **THEN** both are as before

### Requirement: Weights and letter spacing in a file
A file SHALL hold the weight and the letter spacing of a text or shape, and neither where it is Regular or 0%. Texts and
shapes of older malzeit SHALL have neither and look as before.

#### Scenario: A spaced title comes back
- **WHEN** a semibold text with a letter spacing of 12% is saved and the file opened again
- **THEN** the text has both, and a regular text beside it has neither in the file

### Requirement: Opacity in a file
A file SHALL hold the opacity of objects and groups, and leave out 100%. A board of an older version SHALL open with
everything at 100%.

#### Scenario: Save and open a faded group
- **WHEN** the user saves a board with a group of 40% that holds an object of 50% and opens the file
- **THEN** both have the opacity they had

### Requirement: Shadows in a file
The shadows of shapes and images SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 20 or higher from
then on. Objects in older files SHALL have none.

#### Scenario: Save and open shadows
- **WHEN** the user saves a board with a raised shape, a sunken image and a custom shadow and opens the file again
- **THEN** all three are as before

### Requirement: Smooth corners in a file
Which corners of a polygon are smooth SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are
written in format version 20 or higher from then on. Polygons in older files SHALL keep their straight sides.

#### Scenario: Smooth corners come back
- **WHEN** the user saves a board with a polygon with a smooth and two sharp corners and opens the file again
- **THEN** the same corner is smooth

### Requirement: Gradients in a file
The gradients of shapes SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 20 or higher from
then on. Shapes in older files SHALL keep their plain fills.

#### Scenario: Save and open a gradient
- **WHEN** the user saves a board with a linear and a radial gradient and opens the file again
- **THEN** both are as before

### Requirement: Fills and outlines of frames in a file
The fill and the outline of a frame SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 21 or
higher from then on. Frames in older files SHALL be white with the thin edge.

#### Scenario: Save and open a styled frame
- **WHEN** the user saves a board with a frame that has a gradient and a dashed outline and one without a fill, and opens the file again
- **THEN** both are as before

### Requirement: A line for each object
A `.malzeit` file SHALL have a line of its own for the format version, for the description and the tags, for the grid, for the palette, for each object and
for each picture, and SHALL end with a line break. A change of one object SHALL change only the line of that object, and
an object added on top SHALL only add a line. What malzeit puts on the clipboard, keeps in the browser and sends to a
room SHALL NOT be laid out in lines.

#### Scenario: Move one box
- **WHEN** the user saves a board with a stroke, a rectangle and a note, moves the rectangle and saves again
- **THEN** the two files differ in one line, that of the rectangle

#### Scenario: Add an object
- **WHEN** the user saves a board with a rectangle, draws a second one and saves again
- **THEN** the second file has one line more, and all lines of the first

### Requirement: The same board gives the same file
The properties of an object SHALL always be written in the same order, whatever was done to the object before. A board
that is opened from a file this malzeit wrote and saved without a change SHALL give the same file.

#### Scenario: Take a change back
- **WHEN** the user saves a board with a filled rectangle, takes the fill away, undoes that and saves again
- **THEN** both files are the same

#### Scenario: Save an opened board
- **WHEN** the user opens a saved board and saves it without a change
- **THEN** the new file is the same as the opened one

### Requirement: Description and tags in a file
A file SHALL hold the board's description and tags in one line before all objects, as plain text that names both, so that a text
search over a folder of files finds the line and it can be understood by itself. Files are written in format version 21 or higher from then
on. A file whose description or tag is longer than a board takes SHALL NOT open.

#### Scenario: The description comes back
- **WHEN** the user saves a board described as "How login works" with the tag "API", starts a new board and opens the file
- **THEN** the board has the same description and tag

#### Scenario: Search the files
- **WHEN** somebody searches the lines of the saved file for "login"
- **THEN** the line found is the fourth of the file and holds the whole description and all tags

### Requirement: Description and tags of an opened file
Opening a file SHALL bring its description and tags in place of those before, also in a room. A file without them, such as one of
an older malzeit, SHALL open without; the next save asks for the description. A board with a description or a tag SHALL NOT count as
empty when another is about to take its place.

#### Scenario: An old board has no description
- **WHEN** the board has a description and the user opens a file saved by malzeit 0.7.0, then presses Ctrl+S
- **THEN** the board has the objects of the file and no description, and the dialog asks for one

#### Scenario: Only a description to lose
- **WHEN** the user describes an empty board and opens a file
- **THEN** malzeit asks whether to replace the unsaved changes

### Requirement: Hidden titles in a file
That the title of a frame is hidden SHALL be saved and come back, also from the clipboard, from the browser and in a room. Files are written in format version 22 or
higher from then on. Frames in older files SHALL show their titles.

#### Scenario: Save and open a frame with a hidden title
- **WHEN** the user saves a board with a frame whose title is hidden and one whose title shows, and opens the file again
- **THEN** both are as before
