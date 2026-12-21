## ADDED Requirements

### Requirement: Tooltips
Every control of the toolbar, the active tool's row, the menu and name at the top left, the
bottom left controls, the quick bar with its popovers, and every button of the inspector SHALL
have a tooltip with its name and, when it has a key, the key in a badge beside the name. Where
the current setting of a tool or a choice matters, a second, smaller line SHALL show it. An item
of an open menu shows its name and key itself and SHALL have none. No control SHALL use the
browser's own tooltip.

#### Scenario: Name and key
- **WHEN** the pointer rests on the eraser's button
- **THEN** its tooltip shows "Eraser" and the key E

#### Scenario: A control that cannot be used
- **WHEN** there is nothing to undo and the pointer rests on the undo button
- **THEN** its tooltip shows "Undo" and the key Ctrl+Z (Command on macOS)

#### Scenario: The setting in the second line
- **WHEN** the pen draws in red and the pointer rests on its button
- **THEN** the tooltip shows "Pen", the key P, and below them "Red, medium"

#### Scenario: No native tooltips
- **WHEN** any tool is active or a rectangle is selected
- **THEN** no control on the page has a tooltip of the browser's

### Requirement: When a tooltip shows
A tooltip SHALL show when the pointer has rested on its control for about 400 ms or the control
gets the keyboard focus, and at once when the pointer comes from a control whose tooltip showed.
It SHALL go when the pointer or the focus leaves, on a press and on Escape, which does what it
does without a tooltip. Touch SHALL show none.

#### Scenario: After a delay, then at once
- **WHEN** the pointer rests on the text tool's button and then moves to the note tool's
- **THEN** the first tooltip shows after the delay, the second at once

#### Scenario: With the keyboard
- **WHEN** the user moves the focus to the note tool's button with Tab
- **THEN** its tooltip shows, and a screen reader gets the key and the setting as the button's description

#### Scenario: What hides it
- **WHEN** a rectangle is selected, a tooltip shows, and the user presses Escape
- **THEN** the tooltip is gone and nothing is selected, as without a tooltip

#### Scenario: No tooltip on touch
- **WHEN** the user taps the eraser's button on a touch screen
- **THEN** the eraser is active and no tooltip shows

### Requirement: Where a tooltip goes
A tooltip SHALL go above its control, or below it when there is no room above, inside the window,
with an arrow at the control. It SHALL NOT cover its control, and SHALL let clicks through to
what is below it.

#### Scenario: Above, or below at the top
- **WHEN** the pointer rests on the redo button at the bottom left, then on the pen's button at the top
- **THEN** the first tooltip is above its button, the second below its button

#### Scenario: Clicks go through
- **WHEN** the pen's tooltip hangs over the pen's row
- **THEN** a click there reaches the row
