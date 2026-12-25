# canvas-navigation Specification

## Purpose

The canvas is the endless grey surface everything in malzeit is drawn on. This capability
covers how it fills the page and how a user moves around it with a mouse or with fingers.

## Requirements

### Requirement: Endless grey canvas
The canvas SHALL fill the browser window beside the inspector, have a plain light grey background,
`#ececec`, unless the grid is on (see `layout`),
and have no edges: it can be moved in every direction without limit.

#### Scenario: Open the app
- **WHEN** the app's page has loaded
- **THEN** a light grey canvas fills the window beside the inspector, with no scroll bars

#### Scenario: Window resized
- **WHEN** the user resizes the browser window
- **THEN** the canvas fills the new size beside the inspector, and what was drawn keeps its position relative to the top left corner of the canvas

#### Scenario: A frame on the grey board
- **WHEN** the user draws a frame and a rectangle with the light grey fill beside it
- **THEN** the frame's inside is white, the board around it grey, and the rectangle's fill differs from the board

### Requirement: Pan with the mouse
The user SHALL move the view by dragging with the middle mouse button, or with the left button
while holding the space bar. Panning SHALL NOT draw.

#### Scenario: Middle-button drag
- **WHEN** the user drags with the middle mouse button pressed
- **THEN** the canvas moves with the pointer, and no stroke is drawn

#### Scenario: Space and drag
- **WHEN** the user holds the space bar and drags with the left mouse button
- **THEN** the canvas moves with the pointer, and no stroke is drawn

### Requirement: Zoom at the pointer
Turning the mouse wheel SHALL zoom in and out around the point under the pointer, between 10%
and 800%.

#### Scenario: Zoom in
- **WHEN** the user turns the wheel away from them with the pointer over a point of a drawing
- **THEN** the view zooms in, and that point of the drawing stays under the pointer

#### Scenario: Zoom limits
- **WHEN** the user keeps zooming in past 800% or out past 10%
- **THEN** the zoom stays at the limit

### Requirement: Show and reset the zoom
The zoom display between the zoom out and the zoom in button (see "The controls at the bottom
left" in `page-layout`) SHALL show the current zoom as a percentage. Clicking the percentage
SHALL set the zoom back to 100% around the centre of the canvas. The buttons SHALL zoom around
the centre of the canvas to the next of 10%, 25%, 50%, 75%, 100%, 150%, 200%, 300%, 400%, 600%
and 800%, out or in, and SHALL stop following a person as zooming with the wheel does (see
`presence`).

#### Scenario: Reset the zoom
- **WHEN** the zoom is 250% and the user clicks the zoom display
- **THEN** the zoom becomes 100% and the display shows 100%

#### Scenario: Zoom in with the button
- **WHEN** the zoom is 100% and the user clicks zoom in twice
- **THEN** the zoom is 200%, and the point at the centre of the canvas stays there

#### Scenario: Between two steps
- **WHEN** the zoom is 130% after using the wheel and the user clicks zoom out
- **THEN** the zoom is 100%

#### Scenario: At the limit
- **WHEN** the zoom is 800% and the user clicks zoom in
- **THEN** the zoom stays at 800%

### Requirement: Canvas gestures stay on the canvas
Wheel turns and drags on the canvas SHALL NOT scroll or zoom the browser page, and the
browser's context menu SHALL NOT open on the canvas.

#### Scenario: Ctrl and wheel
- **WHEN** the user holds Ctrl and turns the wheel over the canvas
- **THEN** the canvas zooms and the browser's page zoom stays as it was

### Requirement: Sharp on high-density screens
The canvas SHALL be drawn at the screen's device pixel ratio, so lines are not blurred on
high-density screens.

#### Scenario: Screen with device pixel ratio 2
- **WHEN** the app runs on a screen with a device pixel ratio of 2
- **THEN** the canvas is drawn with two device pixels for each CSS pixel in both directions

### Requirement: Move the view with fingers
Dragging one finger over the canvas SHALL pan the view. Two fingers SHALL zoom and pan it: the places of the board
under the two fingers SHALL stay under them, within the limits of the zoom. When one of two fingers is lifted, the
other SHALL go on panning without a jump. Further fingers SHALL do nothing. Moving the view with fingers SHALL stop following a person as zooming with the wheel
does (see `presence`).

#### Scenario: One finger
- **WHEN** the pen is active and the user drags one finger over the board
- **THEN** the board moves with the finger, and no stroke is drawn

#### Scenario: Two fingers
- **WHEN** the user puts two fingers on two objects and moves the fingers apart to twice their distance
- **THEN** the zoom doubles, and each object is still under its finger

#### Scenario: One of two fingers is lifted
- **WHEN** the user zooms with two fingers, lifts one and drags the other
- **THEN** the board does not jump, and moves with the finger that is left

### Requirement: Fingers do not change the board
A finger SHALL NOT draw, select, move, write, erase, tick a box or open anything on the canvas, whatever tool is
active, and neither SHALL a tap or a double tap. The others in a room SHALL NOT see a finger as a pointer (see `presence`). The mouse and a pen SHALL work as before on the same device.

#### Scenario: Tap an object
- **WHEN** Select is active and the user taps a sticky note, and then taps it twice
- **THEN** the note is not selected and not opened for writing

#### Scenario: A finger beside the mouse
- **WHEN** the user pans with a finger on a notebook with a touchscreen, and then draws a stroke with the mouse
- **THEN** the board has moved, and the stroke is on it

### Requirement: Show the whole board
`1` and a button (see "The controls at the bottom left" in `page-layout`) SHALL show all objects, centred, at the zoom that fits them into the window with a margin, at 100% at most. On an empty board
they SHALL go back to the start: 100%, with the origin in the top left corner. They SHALL stop following a person as zooming with the wheel does (see `presence`), and SHALL work whether the
overview map shows or not (see `overview-map`).

#### Scenario: Show the whole board
- **WHEN** two notes are five windows apart and the user presses 1
- **THEN** both are in the window, with the middle between them at its centre

#### Scenario: A small board stays at 100%
- **WHEN** the board has one small note, the zoom is 300% and the user clicks the button that shows the whole board
- **THEN** the zoom is 100% and the note is in the middle

#### Scenario: Show an empty board
- **WHEN** the board is empty, the user has panned and zoomed, and presses 1
- **THEN** the view is as in a new board

### Requirement: Show the selection
`2` and a button SHALL show the selected objects, centred, at the zoom that fits them into the window with room for the quick bar around them, at 200% at most, and SHALL stop following a person. With
nothing selected the key SHALL do nothing, and the button SHALL be off and say that nothing is selected.

#### Scenario: Show the selection
- **WHEN** one of two notes far apart is selected and the user presses 2
- **THEN** the note is in the middle of the window at 200%, still selected, and its quick bar does not lie over it

#### Scenario: Show a large selection
- **WHEN** the user selects all of a board larger than the window and presses 2
- **THEN** all of it is in the window

#### Scenario: Nothing to show
- **WHEN** nothing is selected and the user presses 2, and rests the pointer on the button
- **THEN** the view stays, and the tooltip says that nothing is selected
