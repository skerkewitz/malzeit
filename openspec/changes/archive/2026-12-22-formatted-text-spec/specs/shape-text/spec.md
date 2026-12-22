## MODIFIED Requirements

### Requirement: Markdown in a shape
A shape with Markdown on SHALL show its text formatted as `formatted-text` says, in its text size,
headings larger, and fitted as its text fit says. A text without marks, lists and links SHALL look the
same with Markdown on or off.

#### Scenario: A bold label
- **WHEN** the user writes "**API**" in a new rectangle and presses Escape
- **THEN** the rectangle shows "API" in bold in its middle, without the stars

#### Scenario: A link in a shape without fill
- **WHEN** a rectangle without fill shows the link "plan" to "https://example.com/plan", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab

#### Scenario: A growing shape with a link
- **WHEN** a rectangle grows with its text and the user writes "plan" as a link to an address of several lines and presses Escape
- **THEN** the rectangle is no taller than before writing, as "plan" fits it

### Requirement: Ticking a box in a shape
A box in a shape SHALL be ticked and unticked, and the pointer SHALL show the same on it, as "Ticking a
box" and "What the pointer shows on a box" in `formatted-text` say, with the text centred or aligned
left, and also inside a shape without fill.

#### Scenario: Tick a box in a shape
- **WHEN** a rectangle without fill shows empty boxes before "slides" and "room", Select is active and the user Ctrl+clicks the box before "slides"
- **THEN** that box is ticked, the rectangle's text holds "- [x] slides", the selection does not change, and the same click again empties the box

#### Scenario: Tick a box in text aligned left
- **WHEN** the text of a rectangle with an empty box is aligned left and the user Ctrl+clicks the box
- **THEN** the box is ticked

#### Scenario: A box in a locked shape
- **WHEN** a rectangle with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

#### Scenario: A box in a grouped shape
- **WHEN** a rectangle with an empty box is in a group and the user Ctrl+clicks the box
- **THEN** the box is ticked, and the group is not selected

#### Scenario: The tooltip of a box in a shape
- **WHEN** a rectangle without fill shows an empty box and the user rests the pointer on it with Select active
- **THEN** the pointer is a hand, and a tooltip shows "Tick" and Ctrl+click

## REMOVED Requirements

### Requirement: Writing Markdown in a shape
**Reason**: The rule holds for every object with text, not only for notes (ADR-6HPH4WQX).
**Migration**: Stated in "The source while writing", "Formatting keys while writing" and "Lists continue on Enter" in `formatted-text`; the scenario is under the keys.

### Requirement: Markdown switch for shapes
**Reason**: One switch, stated once for every object with text (ADR-6HPH4WQX).
**Migration**: Stated in "Markdown switch" and "Markdown for new objects" in `formatted-text`, with its scenarios.
