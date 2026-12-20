# connectors Specification

## Purpose

Keeping a diagram connected while it is rearranged: the ends of lines and arrows stick to the
shapes, notes and texts they were drawn to.

## Requirements

### Requirement: Ends stick where they are drawn
When a line or arrow is drawn, an end that is placed on a shape of any kind, a note, text,
Mermaid diagram or image SHALL stick to it. On means inside it or within 6 screen pixels of its
outline, for shapes with and without a fill. Where such objects overlap, the end SHALL stick to
the one drawn last. The end SHALL stay where the user put it, not jump to another point of the
object.

#### Scenario: Arrow between two notes
- **WHEN** the user draws an arrow from inside one note to inside another
- **THEN** the arrow's start sticks to the first note and its end to the second

#### Scenario: End on empty space
- **WHEN** the user draws an arrow from a rectangle to an empty spot
- **THEN** only the arrow's start sticks

#### Scenario: Arrow to a diagram
- **WHEN** the user draws an arrow from a note to inside a Mermaid diagram
- **THEN** the arrow's end sticks to the diagram

#### Scenario: Arrow to a part of a screenshot
- **WHEN** the user draws an arrow from a note to a button in a pasted screenshot and then makes the image twice as large
- **THEN** the arrow's end sticks to the image and still points at the button

#### Scenario: Arrow from a diamond to a cylinder
- **WHEN** the user draws an arrow from the tip of a diamond to the side of a cylinder
- **THEN** the arrow's start sticks to the diamond and its end to the cylinder

### Requirement: Show where an end will stick
While the user drags the end of a line or arrow, the object it would stick to SHALL be
highlighted.

#### Scenario: Over a rectangle
- **WHEN** the user is drawing an arrow and the pointer is over a rectangle
- **THEN** the rectangle is highlighted until the pointer leaves it

### Requirement: Stuck ends follow
When an object is moved or resized, every end stuck to it SHALL move with it and keep its place
relative to the object. When a text's size changes because its text is changed, a Mermaid
diagram's size because its source is changed, or a growing shape's height because its text is
changed, its stuck ends SHALL keep their place relative to its box.

#### Scenario: Move a connected note
- **WHEN** an arrow runs from note A to note B and the user moves note B 200 pixels down
- **THEN** the arrow's start stays at note A and its end moves 200 pixels down with note B

#### Scenario: Resize a connected rectangle
- **WHEN** an arrow ends at the middle of a rectangle's right side and the rectangle is made twice as wide from its left side
- **THEN** the arrow ends at the middle of the new right side

#### Scenario: A diagram grows
- **WHEN** an arrow ends at the middle of a diagram's right side and the diagram becomes wider because a box is added to its source
- **THEN** the arrow ends at the middle of the new right side

#### Scenario: A shape grows with its text
- **WHEN** an arrow ends at the bottom of a growing rectangle and the user types two more lines into it
- **THEN** the arrow ends at the rectangle's new bottom

### Requirement: Unstick
An end SHALL stop sticking when its line or arrow is moved without the object it sticks to,
when that end is dragged by its handle to a place without such an object, and when the object
is removed. An end dragged by its handle onto another object SHALL stick to that object. A
line or arrow moved together with the objects it sticks to SHALL stay stuck.

#### Scenario: Move the arrow alone
- **WHEN** an arrow is stuck to two rectangles and the user selects only the arrow and moves it
- **THEN** the arrow moves and neither of its ends sticks any more

#### Scenario: Delete a connected rectangle
- **WHEN** an arrow is stuck to a rectangle and the user deletes the rectangle
- **THEN** the arrow stays where it was, and its end no longer sticks

#### Scenario: Move everything
- **WHEN** an arrow and both rectangles it sticks to are selected and moved
- **THEN** the arrow still sticks to both

### Requirement: Stuck ends stay stuck in a room
In a room, every end stuck to an object SHALL be shown at its place on that object on every
board, whatever order the changes of the people in the room reach the server in, and after any
undo or redo. An end stuck to an object that a colleague removed SHALL stay where it is, and
SHALL stick to the object again when the removal is undone.

#### Scenario: Move and stick at the same time
- **WHEN** Anna moves a rectangle 300 pixels to the right while Ben sticks the end of an arrow to its left side, and Ben's change reaches the server after Anna's
- **THEN** both see the arrow end at the middle of the rectangle's left side in its new place

#### Scenario: A move undone after a colleague stuck an arrow to it
- **WHEN** Anna moves a rectangle, Ben sticks an arrow to it in its new place, and Anna undoes her move
- **THEN** both see the rectangle back in its old place and the arrow end still at its place on the rectangle
