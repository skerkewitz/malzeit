# board-export Specification

## Purpose

Taking a sketch to places that do not run malzeit: exporting the selection or the whole board
as a PNG or SVG image, as a download or on the clipboard.

## Requirements

### Requirement: Export dialog
Ctrl+Shift+E (Command+Shift+E on macOS) and Export in the menu (see `page-layout`) SHALL open the
export dialog, also while a text or note is open, which is finished first. The dialog SHALL say
what will be exported and offer the background, Copy image, Download PNG, Download SVG and
Cancel. Cancel and Escape SHALL close it without exporting; a download or a copy SHALL close it
too.

#### Scenario: Open with the key
- **WHEN** the board has a rectangle and the user presses Ctrl+Shift+E
- **THEN** the export dialog opens and says that the whole board will be exported

#### Scenario: Open from the menu
- **WHEN** the board has a rectangle and the user chooses Export in the menu
- **THEN** the export dialog opens

#### Scenario: Export while writing
- **WHEN** the user is writing "API" in a new note and presses Ctrl+Shift+E
- **THEN** the note is finished with the text "API", and the export dialog opens

#### Scenario: Cancel
- **WHEN** the user selects a rectangle, opens the export dialog and presses Escape
- **THEN** the dialog closes, nothing is downloaded or copied, and the rectangle is still selected

#### Scenario: Keys in the dialog
- **WHEN** a rectangle is selected, the export dialog is open and the user presses Delete and `R`
- **THEN** the rectangle is still on the board and selected, and the tool has not changed

### Requirement: What is exported
When objects are selected, an export SHALL hold only the selected objects, and
with a frame everything in it; otherwise it SHALL
hold the whole board. Objects SHALL appear in their drawing order, and
frames with their titles where the board draws them. Selection outlines,
handles, the pointer and the lasso SHALL NOT appear in the image.

#### Scenario: Selection only
- **WHEN** the board has a red rectangle and a blue ellipse, the user selects the ellipse and downloads a PNG
- **THEN** the image shows the ellipse and no part of the rectangle, and no selection outline

#### Scenario: Nothing selected
- **WHEN** the board has a red rectangle and a blue ellipse, nothing is selected, and the user downloads a PNG
- **THEN** the image shows both

#### Scenario: Export one frame
- **WHEN** the board has a frame with a note and a rectangle outside, and the user selects the frame and downloads an SVG
- **THEN** the image holds the frame with its name and the note, and not the rectangle

#### Scenario: Export an inner frame
- **WHEN** the user selects a frame that is in another one and downloads an SVG
- **THEN** the image holds the frame with what is in it, without its title

### Requirement: An empty board
When the board has no objects, export SHALL show a message that there is nothing to export and
SHALL NOT open the dialog.

#### Scenario: Empty board
- **WHEN** the board is empty and the user presses Ctrl+Shift+E
- **THEN** a message says that there is nothing to export, and no dialog opens

### Requirement: Crop
The image SHALL cover everything that is drawn of the exported objects, and at least the box a selection of them shows, widened by 24 board
units on every side: also text that runs out of a shape, the width of lines, heads, texts of connectors, titles of
frames and shadows of notes. Text the board cuts off SHALL be cut off in the image too. PNG, SVG and the
copied image SHALL cover the same, and nothing of the rest of the board SHALL be in it.

#### Scenario: A single rectangle
- **WHEN** the board has only a rectangle 200 wide and 100 high with a line 3 wide and the user downloads an SVG
- **THEN** the image is 251 by 151 board units, with the outer edge of the rectangle's line 24 units from each edge

#### Scenario: Text that runs out of a shape
- **WHEN** a rectangle 200 wide and 60 high with the text fit Overflow has eight lines of text, and the user downloads it as PNG and as SVG
- **THEN** both images show all eight lines, with at least 24 units above the first and below the last

#### Scenario: A thick line
- **WHEN** the user exports a horizontal line 50 wide as SVG
- **THEN** the image is 98 units high, with the whole width of the line in it

#### Scenario: A frame at the top of the image
- **WHEN** the user exports a frame with a name
- **THEN** the image has 24 units of space above the name

#### Scenario: Objects without lines
- **WHEN** the board has only an image 200 wide and 100 high and the user downloads an SVG
- **THEN** the image is 248 by 148 board units

### Requirement: Background
The dialog SHALL offer a white or a transparent background, white at first. The choice SHALL
apply to PNG, SVG and the copied image, and SHALL stay for the next export until the page is
reloaded or closed.

#### Scenario: Transparent
- **WHEN** the user picks a transparent background and downloads a PNG of a rectangle
- **THEN** the pixels outside the rectangle's line are fully transparent

#### Scenario: White
- **WHEN** the user downloads a PNG of a rectangle without changing the background
- **THEN** the pixels outside the rectangle's line are white

#### Scenario: The choice stays
- **WHEN** the user picks a transparent background, downloads, and opens the dialog again
- **THEN** the transparent background is picked

### Requirement: PNG
A PNG SHALL show the objects as the board draws them, at two pixels per board unit. When that
would make the longer side of the image more than 8192 pixels, the image SHALL be scaled down
so that its longer side is 8192 pixels.

#### Scenario: Size
- **WHEN** the user downloads a PNG of a rectangle 200 wide and 100 high with a line 3 wide
- **THEN** the image is 502 by 302 pixels

#### Scenario: A very large board
- **WHEN** the board has strokes 10000 units apart and the user downloads a PNG
- **THEN** the longer side of the image is 8192 pixels and both strokes are in it

### Requirement: SVG
An SVG SHALL be measured in board units and draw every object as a vector shape: strokes and
connectors along their paths on the board with heads and dashes, shapes of
every kind with their fill and outline style, and notes, all in their colours and widths. Texts
and the texts of notes and shapes SHALL be SVG text in the board's font, in the same lines and
size as on the board. A Mermaid diagram SHALL be the vector drawing Mermaid makes, with its
labels as text, scaled to the diagram's box.

#### Scenario: Text stays text
- **WHEN** the user exports a note with the text "Login service" as SVG
- **THEN** the file holds "Login service" as text, inside the note's area

#### Scenario: Shapes
- **WHEN** the user exports a red thick rectangle and a blue arrow as SVG
- **THEN** the file draws a red rectangle with a stroke 6 units wide and a blue arrow with its head

#### Scenario: A diagram in an SVG
- **WHEN** the user exports a Mermaid diagram with the boxes "Start" and "End" as SVG
- **THEN** the file holds "Start" and "End" as text, inside the diagram's area

#### Scenario: A filled dashed diamond with text
- **WHEN** the user exports a diamond filled light red with a dashed outline and the text "ok?" as SVG
- **THEN** the file draws the diamond filled light red with a dashed outline, and holds "ok?" as text inside it

#### Scenario: A dashed curved connector
- **WHEN** the user exports a dashed curved connector with a hollow diamond at its start as SVG
- **THEN** the file draws the connector as a dashed curve with an outlined diamond at its start

### Requirement: Download names
A downloaded image SHALL take the board's name, as a saved `.malzeit` file would, with `.png`
or `.svg` in place of `.malzeit`.

#### Scenario: Opened board
- **WHEN** the user opens `architecture.malzeit` and downloads a PNG
- **THEN** the file is named `architecture.png`

#### Scenario: New board
- **WHEN** the user downloads an SVG of a new board at 14:30 on 19 December 2026
- **THEN** the file is named `malzeit-2026-12-19-1430.svg`

### Requirement: Copy image
Copy image SHALL put the PNG on the system clipboard, as it would be downloaded, and a message
SHALL confirm it. Where the browser gives the page no access to write images to the clipboard,
such as a page opened over plain HTTP at a network address, the dialog SHALL NOT show Copy
image. If the browser refuses the copy, a message SHALL say so.

#### Scenario: Copy
- **WHEN** the user opens the export dialog on a board with a rectangle and clicks Copy image
- **THEN** the clipboard holds a PNG image of the rectangle, and a message says the image was copied

#### Scenario: No clipboard access
- **WHEN** the browser gives the page no access to write images to the clipboard and the user opens the export dialog
- **THEN** the dialog offers Download PNG and Download SVG, and no Copy image

#### Scenario: Copy refused
- **WHEN** the user clicks Copy image and the browser refuses to write the image to the clipboard
- **THEN** a message says that the browser did not allow copying

### Requirement: The board stays as it was
Exporting SHALL NOT change the board's objects, the view, the selection or the history, and
SHALL NOT change whether the board has unsaved changes.

#### Scenario: No undo step
- **WHEN** the user draws a stroke and a rectangle, selects the rectangle, downloads a PNG and presses Ctrl+Z
- **THEN** the rectangle is removed, and before that the selection and the view were the same as before the export

#### Scenario: Unsaved stays unsaved
- **WHEN** the user saves the board and then downloads a PNG
- **THEN** the title shows no unsaved mark

### Requirement: Images in an SVG
In an SVG, an image SHALL be its picture, held inside the SVG file, placed as the image's mode
places it and cut off at the image's box, so that the file shows it as the board does, without
malzeit and without network access.

#### Scenario: An image in an SVG
- **WHEN** the user exports a board with a pasted screenshot as SVG and opens the file without network access
- **THEN** the SVG shows the screenshot in the image's place

#### Scenario: A cropped image in an SVG
- **WHEN** the user exports a board with an image whose picture was moved left while cropping as SVG
- **THEN** the SVG shows the part of the picture that the board shows, and nothing outside the image's box

### Requirement: The grid is not exported
An exported image SHALL NOT show the grid, nor the grids of frames.

#### Scenario: Export with the grid on
- **WHEN** the grid is on and the user exports a board with one rectangle as SVG
- **THEN** the image shows the rectangle alone

#### Scenario: Export a frame with columns
- **WHEN** the user exports a board with a frame that has a grid of red columns as SVG
- **THEN** the image shows the frame with its name, and no columns

### Requirement: Rounded corners in an export
A PNG and an SVG SHALL draw a rectangle with the rounded corners it has on the board, scaled to fit
as there (see "Too large a radius" in `shape-tools`).

#### Scenario: Rounded corners in an SVG
- **WHEN** the user exports a filled rectangle with a radius of 30 as SVG
- **THEN** the file draws it with round corners, its fill not reaching the corners of its box

### Requirement: Markdown notes in an SVG
The text of a note with Markdown on SHALL be in an SVG formatted as on the board: each bold,
italic or code piece as SVG text in its weight, style or font, without the marks, and its
bullets, boxes and strikethrough lines drawn as shapes. A PNG SHALL show it as the board does.

#### Scenario: A Markdown note in an SVG
- **WHEN** the user exports a note with Markdown on and the text "ship **today**" as SVG
- **THEN** the file holds "today" as bold text and "ship" as text, and no stars

### Requirement: Links in an SVG
A link in a note with Markdown on SHALL be a link in an SVG, to the same address and opening in a
new tab, so that a browser showing the file opens it on a click. Only the addresses that are
links on the board SHALL be written as links.

#### Scenario: A link in an SVG
- **WHEN** the user exports a note with Markdown on and the text "[plan](https://example.com/plan)" as SVG
- **THEN** the file holds "plan" as text inside a link to "https://example.com/plan"

### Requirement: Markdown shapes and texts in an SVG
The text of a shape or text with Markdown on SHALL be in an SVG formatted and aligned as on the
board, as that of a note is (see "Markdown notes in an SVG" and "Links in an SVG"), and not cut to
the shape. A text without marks SHALL be written as with Markdown off. A PNG SHALL show both as the
board does.

#### Scenario: A Markdown shape in an SVG
- **WHEN** the user exports a rectangle with Markdown on and the text "**API**" as SVG
- **THEN** the file holds "API" as bold text centred in the rectangle, and no stars

### Requirement: Connector texts in an export
A PNG and an SVG SHALL show a connector's texts and the gap in its line as the board does, and the
image SHALL be large enough for the texts. In an SVG the texts SHALL be text, formatted as those of
shapes are (see "Markdown shapes and texts in an SVG"), and nothing SHALL be drawn in the gap, so that
a transparent export stays transparent there.

#### Scenario: A labelled arrow in an SVG
- **WHEN** the user exports an arrow with "**reads**" on its line and "n" at its end as SVG with a transparent background
- **THEN** the file holds "reads" in bold and "n" as text, and the arrow's line in two parts

### Requirement: See-through colours in an image
A PNG and an SVG SHALL show see-through colours as the board does (see "See-through lines" in
`drawing-style`). An SVG SHALL hold the opacity apart from the colour, as programs that do not know
`#rrggbbaa` need it.

#### Scenario: A see-through arrow as SVG
- **WHEN** the user exports a thick arrow with a triangle as head in `#1971c280` as SVG
- **THEN** the drawn image has the same colour in the line, in the head and where they meet

#### Scenario: A see-through arrow as PNG
- **WHEN** the user exports a thick arrow with a triangle as head in `#1971c280` as PNG
- **THEN** the image has the same colour in the line, in the head and where they meet

### Requirement: Code blocks in an SVG
A code block SHALL be in an SVG as on the board: its lines as SVG text in a monospaced font with their
spaces, over a background drawn as a shape. A line that is cut off on the board SHALL end at the same
place. A PNG SHALL show it as the board does.

#### Scenario: A code block in an SVG
- **WHEN** the user exports a note with a code block of the lines "if x" and "    y" as SVG
- **THEN** the file holds both lines as monospaced text, the second with its four spaces, and no backticks

#### Scenario: A cut off line in an SVG
- **WHEN** the user exports a note whose long line of code is cut off as SVG
- **THEN** the line ends at the edge of the background in the file too

### Requirement: Fonts in an SVG
An SVG SHALL carry the font files its text is set in, and no others, so that it looks the same in a browser without
malzeit. Text without a font SHALL name the system's, and an SVG with only such text SHALL carry no font.

#### Scenario: Fonts in an SVG
- **WHEN** the user exports a text in Serif, and then a handwritten one with a Cyrillic word in italics and a Greek letter
- **THEN** the first file carries Serif alone, and the second the handwritten font, upright and italic, and Sans for the Greek letter

### Requirement: Colours of code in an SVG
Code in colours (see "Colours in a code block" in `formatted-text`) SHALL have the same colours and the same
background in an SVG and in a PNG as on the board.

#### Scenario: Code in colours in an SVG
- **WHEN** the user exports a note with a code block in `java` with the line `return 1;` as SVG
- **THEN** the file holds "return" and "1" as text in two colours, on the solid background

### Requirement: Tables in an SVG
A table SHALL be in an SVG as on the board: its cells as SVG text, over a grid drawn as a shape, with its links
to click. A PNG SHALL show it as the board does.

#### Scenario: A table in an SVG
- **WHEN** the user exports a note with a table of the header "a" and "b" and the row "1" and "2" as SVG
- **THEN** the file holds the four texts, "a" and "b" in bold, and the grid, and no pipes

### Requirement: Texts with a width in an export
An exported PNG or SVG SHALL show a text with a width on the same lines as the board, and an export of the whole board
SHALL reach to the edge of that width.

#### Scenario: Export a wrapped caption
- **WHEN** the board has only a text with a width that wraps into three lines, and the user exports it as SVG
- **THEN** the SVG shows the same three lines one below the other

### Requirement: Polygons in an export
A PNG and an SVG SHALL show a polygon as the board does. Where its sides cross each other, a part SHALL be filled when a
line from there to the outside crosses an odd number of sides, and a click there SHALL hit it only then.

#### Scenario: A star that crosses itself
- **WHEN** the user draws a five-pointed star in one line with a fill and exports it as SVG
- **THEN** its points are filled and its middle is empty, on the board and in the SVG

### Requirement: Shapes without an outline in an export
A PNG and an SVG SHALL show a shape without an outline as the board does, without a line, in a picture that is no larger for
one.

#### Scenario: An area without an outline in an SVG
- **WHEN** the user exports a light red ellipse without an outline and with the text "ok?" as SVG
- **THEN** the file draws the ellipse light red without a stroke, and holds "ok?" as text

#### Scenario: An area without an outline in a PNG
- **WHEN** the user exports a light blue rectangle without an outline, whose colour is red, as PNG
- **THEN** the picture shows the light blue area and nothing red

### Requirement: Rotated objects in an export
A PNG and an SVG SHALL show a rotated object as the board does. The exported area SHALL go around all that shows of it.

#### Scenario: Export a rotated image
- **WHEN** an image 400 wide and 300 high is turned by 90° and exported as SVG
- **THEN** the SVG shows it on its side, higher than wide

#### Scenario: Export a label that runs upwards
- **WHEN** a text at 270° is exported as SVG
- **THEN** the SVG shows it running upwards, higher than wide

### Requirement: Arcs and flat ends in an export
A PNG and an SVG SHALL show arcs and flat ends as the board does, and their area SHALL hold all that is drawn of an arc.

#### Scenario: A gauge in an SVG
- **WHEN** the user exports an arc without a fill and with flat ends as SVG
- **THEN** it holds an open line without a fill and with flat ends

### Requirement: Weights and letter spacing in an export
A PNG and an SVG SHALL show the weight and the letter spacing of texts and shapes as the board does. In an SVG they SHALL
be properties of the SVG text, which stays one text for each line or piece.

#### Scenario: A spaced title in an SVG
- **WHEN** the user exports a shape whose centred semibold text "TITLE" has a letter spacing of 50%
- **THEN** the SVG holds "TITLE" as one text in weight 600, as wide as on the board and in the middle of the shape

### Requirement: Opacity in an export
A PNG and an SVG SHALL show the opacity of objects and groups as the board does, each as one picture, and marks mixed with what
is below them.

#### Scenario: A faded group in both formats
- **WHEN** a group of 40% with a white button on a black panel is exported as PNG and as SVG
- **THEN** in both the button is white with no black in it, and the panel is grey

### Requirement: Shadows in an export
A PNG and an SVG SHALL show shadows as the board does, and the exported area SHALL hold them.

#### Scenario: Shadows in an SVG
- **WHEN** the user exports a shape with a shadow far below it as SVG
- **THEN** the picture reaches as far down as the shadow, and shows it there

### Requirement: Curved sides in an export
A PNG and an SVG SHALL show the curved sides of a polygon as the board does, with the fill, and the exported area SHALL hold all of them.

#### Scenario: A curve in an SVG
- **WHEN** the user exports a filled polygon whose curves run out of its box as SVG
- **THEN** the SVG has the curves as curves, and the picture is larger than the box by what is outside

### Requirement: Gradients in an export
A PNG and an SVG SHALL show gradients as the board does, with the opacity of their colours.

#### Scenario: Gradients in an SVG
- **WHEN** the user exports a shape with a gradient to a see-through colour as SVG
- **THEN** it holds a gradient with both colours, the second with its opacity

### Requirement: Frames in an exported image
An exported image SHALL show the fill and the outline of frames as the board does at 100%, a thin edge as one unit wide, and SHALL hold all of a thick outline.

#### Scenario: Export a styled frame
- **WHEN** the user exports a frame with a gradient and a dashed outline 24 wide as SVG
- **THEN** the image has the gradient and the dashed line, and reaches 12 units further on each side than the frame, besides its margin

### Requirement: Links on the board in an SVG
A link to an object (see "Links on the board" in `formatted-text`) SHALL lead to that object in an SVG that holds it, in the same tab. In an SVG
without the object it SHALL be text without a link. A PNG SHALL show both as the board does.

#### Scenario: A link to an exported frame
- **WHEN** the user exports a board with a note that has a link to a frame as SVG
- **THEN** the link's text is inside a link to the element that holds the frame

#### Scenario: A link to something that is not in the picture
- **WHEN** the user exports only the note as SVG
- **THEN** the file holds the link's text, looking as on the board, and no link

### Requirement: Titles in an exported image
An exported image SHALL show the tab of a frame where the board draws one, as at 100% and with the same colours, and nothing in its place where the title is hidden.

#### Scenario: Export a frame with a hidden title
- **WHEN** the user exports a dark frame as SVG, hides its title and exports it again
- **THEN** the first image has a dark tab with the name in white, and the second neither, with 24 units of space above the frame's edge

### Requirement: Text aligned right in an exported image
An exported image SHALL show the text of a shape that is aligned right at the place it has on the board. In an SVG its lines SHALL be placed by
their right ends, so that they end there also in a program whose font is wider or narrower.

#### Scenario: Export text aligned right
- **WHEN** the user exports a rectangle whose text is aligned right as SVG and as PNG
- **THEN** in both the text ends at the right of the area for it, as on the board
