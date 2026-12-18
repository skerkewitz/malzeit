# freehand-drawing Specification

## Purpose

The freehand pen is the tool malzeit opens with: the quickest way to sketch an idea. This
capability covers drawing strokes, how they are smoothed, and how they behave when the view
moves.

## Requirements

### Requirement: Pen ready on load
The pen SHALL be the active tool when the page has loaded, so that dragging with the left
mouse button draws without choosing a tool first.

#### Scenario: Draw right away
- **WHEN** the page has loaded and the user drags with the left mouse button
- **THEN** a stroke is drawn along the path of the pointer

### Requirement: Stroke appears while drawing
The stroke SHALL appear and grow while the user drags, not only when the button is released.

#### Scenario: Stroke grows with the pointer
- **WHEN** the user is still dragging with the left mouse button
- **THEN** the part of the stroke drawn so far is visible up to the pointer

### Requirement: Smoothed strokes
The pen SHALL smooth each stroke, so that it shows as one continuous curve without visible
corners between the points the mouse reported. By default the pen tip moves half of the
remaining distance towards the pointer with each reported position, and positions closer than
1.5 screen pixels to the previous point are left out. These defaults were settled by drawing
with a mouse.

#### Scenario: Default settings
- **WHEN** the page loads without stored pen settings
- **THEN** the pen smooths with strength 0.5, leaves out points closer than 1.5 screen pixels, and draws 3 canvas units wide

#### Scenario: Wobbly mouse path
- **WHEN** the user drags the mouse along a path with small jitters
- **THEN** the stroke is a continuous curve with no corners where the pointer's reported positions meet

### Requirement: Dot on a click
A click with the left mouse button without moving SHALL draw a round dot of the stroke's
width.

#### Scenario: Click
- **WHEN** the user presses and releases the left mouse button without moving the pointer
- **THEN** a round dot appears at that point

### Requirement: Stroke style
A stroke SHALL be drawn in the selected colour and width (see `drawing-style`), with round ends
and joins. Its width is in canvas units, so that it gets wider on screen when the view zooms
in.

#### Scenario: Zoomed in
- **WHEN** a stroke was drawn at 100% and the user zooms to 200%
- **THEN** the stroke appears twice as wide on screen

#### Scenario: Coloured stroke
- **WHEN** the user picks blue and thin and draws with the pen
- **THEN** the stroke is blue and 1.5 canvas units wide

### Requirement: Strokes belong to the canvas
Strokes SHALL be kept as vector objects in canvas coordinates. When the view pans or zooms,
they SHALL stay at their place on the canvas and be drawn again sharply at the new zoom.

#### Scenario: Pan after drawing
- **WHEN** the user draws a stroke and then pans the view
- **THEN** the stroke moves with the canvas

#### Scenario: Zoom in on a stroke
- **WHEN** the user zooms in to 800% on a stroke
- **THEN** its edges are as sharp as at 100%

### Requirement: Stroke ends on release
A stroke SHALL continue while the left button is held, also when the pointer leaves the
window, and SHALL end when the button is released.

#### Scenario: Pointer leaves the window
- **WHEN** the user drags out of the browser window and back in while holding the left button
- **THEN** the stroke continues as one stroke until the button is released

### Requirement: Strokes last for the page visit
Strokes SHALL stay until the page is reloaded or closed. Saving them is not part of this
capability.

#### Scenario: Reload
- **WHEN** the user reloads the page
- **THEN** the canvas is empty
