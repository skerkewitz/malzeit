# overview-map Specification

## Purpose

A small picture of the whole board that shows where the view is and moves it, so that people find their way on a large board without zooming out and in.

## Requirements

### Requirement: Show and hide the overview map
`W` and a button SHALL show the overview map, a small picture of the whole board, and hide it again. It SHALL be hidden in a new browser, and the browser
SHALL remember the choice. The overview map SHALL be a part of the page and not of the board: others in a room SHALL NOT see that it is open. Where it is and when it does not show is in
`page-layout`.

#### Scenario: Switch the overview map on
- **WHEN** the user presses W on a new page, reloads the page, and then clicks the overview map's button
- **THEN** there is no overview map at first, it shows after the key and after the reload, and it is gone after the click

#### Scenario: Escape leaves the overview map open
- **WHEN** the overview map shows and the user presses Escape
- **THEN** it still shows

### Requirement: What the overview map shows
The overview map SHALL show all objects of the board small, where they are to each other, and at least as much of the canvas as the window shows at 100%.
Frames SHALL show as areas with their name in them where the name can be read; a name too long for its frame SHALL be cut off, and one with no room for a few letters left out. The view
SHALL show as a rectangle. Where the view reaches past what the map shows, the rectangle SHALL end at the map's edge, and SHALL stay large enough to be seen.

#### Scenario: Objects and frames on the map
- **WHEN** a board has a large frame "Payment" and a small frame "Refunds of last year", and the overview map shows
- **THEN** both frames are on the map where they are to each other, and only "Payment" has its name there

#### Scenario: The rectangle follows the view
- **WHEN** the user pans and zooms with the overview map open
- **THEN** the rectangle moves and changes its size with the view

#### Scenario: The view is far away
- **WHEN** the user pans so far that no object is in the window
- **THEN** a small rectangle at the edge of the overview map shows in which direction the view is

### Requirement: Move the view on the overview map
A click on the overview map SHALL bring that place of the board to the middle of the window, and a drag SHALL move the view along with the pointer, both at the present zoom. A drag that begins on the
rectangle SHALL take hold of it where it was pressed. Neither SHALL change the board, the selection or the tool, or be a step in the history. Moving the view on the map SHALL stop
following a person as panning does (see `presence`).

#### Scenario: Click on the overview map
- **WHEN** the user clicks an object at the edge of a large board on the overview map
- **THEN** the object is in the middle of the window, and the zoom is as before

#### Scenario: Drag the rectangle
- **WHEN** a note is selected and the user drags the rectangle by its corner
- **THEN** the view moves along without a jump at the press, the note is still selected, the board is as it was, and there is nothing new to undo

#### Scenario: Following ends on the map
- **WHEN** Anna follows Stefan and clicks on her overview map
- **THEN** her view goes there and stays there when Stefan pans

### Requirement: The overview map keeps the board fast
Panning and zooming SHALL move only the rectangle. The picture SHALL be drawn again a moment after a change of the board, not during a drag. While the overview map is hidden, it SHALL cost
nothing.

#### Scenario: Drag with the overview map open
- **WHEN** the user pans, and then drags a rectangle to another place in many small steps, with the overview map open
- **THEN** the picture is not drawn again before the button comes up, and shortly afterwards shows the rectangle at its new place

#### Scenario: A colleague draws on the map
- **WHEN** Anna has the overview map open and Stefan adds a note far away from the others
- **THEN** her overview map shows the note a moment later, without anything she does

### Requirement: No shadows on the overview map
The overview map SHALL show shapes and images without their shadows.

#### Scenario: A raised shape on the map
- **WHEN** a shape with a wide black shadow is on the board and the overview map is open
- **THEN** the map shows the shape and nothing black around it

### Requirement: Gradients on the overview map
The overview map SHALL show the gradients of shapes.

#### Scenario: A gradient on the map
- **WHEN** a large shape with a gradient from light to dark is on the board and the overview map is open
- **THEN** the shape is light at the top and dark at the bottom there too

### Requirement: Frames on the map in their colours
The map SHALL show a frame with its fill and its outline.

#### Scenario: A dark frame on the map
- **WHEN** a frame has a black fill
- **THEN** the map shows it black
