# key-hints Specification

## Purpose

The keys that change what the user is doing right now, shown while they would help. Where the line is and how it is
switched off is in `page-layout`.

## Requirements

### Requirement: The keys of the present action
While the user draws, moves, resizes or reshapes something, a line SHALL name each key that changes the outcome of that
action and say in a few words what it does. When no key does, and when nothing is going on, there SHALL be no line.

#### Scenario: Draw an arrow
- **WHEN** a rectangle is on the board and the user is drawing an arrow
- **THEN** the line says that Shift turns it in steps of 45° and that Ctrl ends it exactly at the pointer, and after the release it is gone

#### Scenario: No keys for the pen
- **WHEN** the user draws with the pen
- **THEN** no line shows

#### Scenario: Move and resize
- **WHEN** the user moves one of two rectangles and then resizes it
- **THEN** the line names Ctrl while it moves, and Shift and Ctrl while it is resized

#### Scenario: The keys of a polygon
- **WHEN** the user sets the first corner of a polygon and then two more
- **THEN** the line names Backspace and Escape from the first corner on, and Enter once the corners enclose something

#### Scenario: Not without an action
- **WHEN** a drawing tool is active and the pointer moves over the board without a press
- **THEN** no line shows

#### Scenario: Move with the keys
- **WHEN** the user moves a rectangle with the arrow keys and then pauses
- **THEN** the line names Shift for steps of 10, and is gone after the pause

### Requirement: No key without an effect
The line SHALL NOT name a key that makes no difference to the present action, such as Shift for a circle, or Ctrl (Command
on macOS) with nothing to snap or stick to.

#### Scenario: Only keys that do something
- **WHEN** the user draws a rectangle, and then a circle, on a board with nothing to snap to
- **THEN** the line names only Shift for the rectangle, and there is none for the circle

### Requirement: A held key stands out
A key of the line SHALL be highlighted while it is held, by more than its colour. Pressing or releasing a key SHALL change
neither which keys the line names nor its size or place.

#### Scenario: Hold Shift
- **WHEN** the user is drawing a rectangle and holds Shift, then releases it
- **THEN** Shift is highlighted while it is down, and the line stays the same size in the same place

### Requirement: The keys while cropping
While an image is cropped, the line SHALL say that Enter and Escape end it, also with the key hints switched off, and name the
keys of a drag beside them.

#### Scenario: Crop with the key hints off
- **WHEN** the key hints are switched off and the user opens cropping of an image
- **THEN** the line says that Enter and Esc finish, until cropping ends

### Requirement: Who sees the keys
The line SHALL be a part of the page and not of the board: it SHALL NOT be in exports or show for others in a room. An action by
touch, the viewing page and Zen Mode (see `page-layout`) SHALL show none.

#### Scenario: In a room
- **WHEN** Anna is drawing a rectangle in a room with Stefan
- **THEN** the line shows for Anna and not for Stefan

#### Scenario: Crop by touch
- **WHEN** the user opens cropping by touch
- **THEN** no line shows

#### Scenario: Keys and the viewing page
- **WHEN** a polygon is being drawn and the browser reports a finger as the main input
- **THEN** the viewing page shows without the line
