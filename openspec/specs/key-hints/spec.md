# key-hints Specification

## Purpose

The keys that change what the user is doing right now, shown in the hint bar while they would help. Where that bar is and how it is
switched off is in `page-layout`.

## Requirements

### Requirement: The keys of what is going on
While the user draws, moves, resizes or reshapes something, the hint bar SHALL name each key that changes the outcome of that
action and say in a few words what it does. During every drag, also one that selects, erases or moves the view, it SHALL name Escape, which gives the drag up
(see `giving-up`), from the moment the pointer has moved further than in a click. When no key does anything, and when nothing is going on, there SHALL be no hint bar.

#### Scenario: Draw an arrow
- **WHEN** a rectangle is on the board and the user is drawing an arrow
- **THEN** the hint bar says that Shift turns it in steps of 45°, that Ctrl ends it exactly at the pointer and that Escape gives it up, and after the release it is gone

#### Scenario: Only Escape for the pen
- **WHEN** the user draws with the pen
- **THEN** the hint bar names only Escape

#### Scenario: Escape while the view is moved
- **WHEN** the user moves the view with the middle button
- **THEN** the hint bar names only Escape, and after the release or after Escape it is gone

#### Scenario: No hint bar for a click
- **WHEN** the user presses with the pen and does not move the pointer
- **THEN** no hint bar shows

#### Scenario: Move and resize
- **WHEN** the user moves one of two rectangles and then resizes it
- **THEN** the hint bar names Ctrl and Escape while it moves, and Shift, Alt, Ctrl and Escape while it is resized

#### Scenario: The keys of a polygon
- **WHEN** the user sets the first corner of a polygon and then two more
- **THEN** the hint bar names Backspace and Escape from the first corner on, and Enter once the corners enclose something

#### Scenario: Not without an action
- **WHEN** a drawing tool is active and the pointer moves over the board without a press
- **THEN** no hint bar shows

#### Scenario: Move with the keys
- **WHEN** the user moves a rectangle with the arrow keys and then pauses
- **THEN** the hint bar names Shift for steps of 10, and is gone after the pause

### Requirement: No key without an effect
The hint bar SHALL NOT name a key that makes no difference to the present action, such as Shift for a circle, or Ctrl (Command
on macOS) with nothing to snap or stick to.

#### Scenario: Only keys that do something
- **WHEN** the user draws a rectangle, and then a circle, on a board with nothing to snap to
- **THEN** the hint bar names Shift and Escape for the rectangle, and only Escape for the circle

### Requirement: A held key stands out
A key of the hint bar SHALL be highlighted while it is held, by more than its colour. Pressing or releasing a key SHALL change
neither which keys the hint bar names nor its size or place.

#### Scenario: Hold Shift
- **WHEN** the user is drawing a rectangle and holds Shift, then releases it
- **THEN** Shift is highlighted while it is down, and the hint bar stays the same size in the same place

### Requirement: The keys while cropping
While an image is cropped, the hint bar SHALL say that Enter and Escape end it, also with the key hints switched off.
During a drag it SHALL name Escape, which then gives only the drag up, in their place and also with the key hints switched off, with the other keys of the drag beside it.

#### Scenario: Crop with the key hints off
- **WHEN** the key hints are switched off and the user opens cropping of an image
- **THEN** the hint bar says that Enter and Esc finish, during a drag of the picture that Esc gives it up, and after cropping there is none

### Requirement: Who sees the keys
The hint bar SHALL be a part of the page and not of the board: it SHALL NOT be in exports or show for others in a room. An action by
touch, the viewing page and Zen Mode (see `page-layout`) SHALL show none.

#### Scenario: In a room
- **WHEN** Anna is drawing a rectangle in a room with Stefan
- **THEN** the hint bar shows for Anna and not for Stefan

#### Scenario: Crop by touch
- **WHEN** the user opens cropping by touch
- **THEN** no hint bar shows

#### Scenario: Keys and the viewing page
- **WHEN** a polygon is being drawn and the browser reports a finger as the main input
- **THEN** the viewing page shows without the hint bar

### Requirement: The keys while rotating
While the user rotates something, the hint bar SHALL name Shift for steps of 15° and Escape.

#### Scenario: Rotate an image
- **WHEN** the user drags the rotate handle of an image
- **THEN** the hint bar names Shift and Escape, and neither after the release

### Requirement: Alt while a polygon is drawn
While a polygon is being drawn and another corner can be set, the hint bar SHALL name Alt for a smooth corner, highlighted while it is held.

#### Scenario: Hold Alt for a smooth corner
- **WHEN** the user has set two corners of a polygon and holds Alt
- **THEN** the hint bar names Alt for a smooth corner and highlights it, and the outline shown curves through the corner at the pointer
