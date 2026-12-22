# Spec Delta

## MODIFIED Requirements

### Requirement: Headings and lists
In a note with Markdown on, a line starting with one to six `#` and a space SHALL be a heading,
larger and bold the fewer `#` it has. A line starting with `-`, `*` or `+` and a space SHALL be a
bullet item, one starting with a number, `.` or `)` and a space a numbered item with that number,
and an item starting with `[ ]` or `[x]` an empty or a ticked box. An item indented under another
SHALL be one level deeper. Each typed line SHALL stay a line of its own.

#### Scenario: A checklist
- **WHEN** the user writes "- [ ] slides" and "- [x] room" on two lines of a new note and presses Escape
- **THEN** the note shows an empty box before "slides" and a ticked box before "room", and no brackets

#### Scenario: Bold and a heading
- **WHEN** the user writes "# Plan" and "ship **today**" on two lines of a new note and presses Escape
- **THEN** the note shows "Plan" larger and bold, and "ship today" with "today" bold, without the hash and the stars

## ADDED Requirements

### Requirement: Ticking a box
With Select or Lasso active, Ctrl+click or Cmd+click on a box in a note with Markdown on SHALL
tick it, or untick a ticked one, without opening the note and without changing the selection. Both
keys SHALL count on every system. A click without them, a drag and a double-click on a box SHALL
do what they do on the rest of the note. A box in a locked note SHALL NOT be ticked; one in a
grouped note SHALL.

#### Scenario: Tick a box
- **WHEN** a note shows an empty box before "slides", Select is active and the user Ctrl+clicks the box
- **THEN** the box is ticked, the note's text holds "- [x] slides", and the selection does not change

#### Scenario: Untick a box
- **WHEN** a note shows a ticked box before "room" and the user Ctrl+clicks the box
- **THEN** the box is empty

#### Scenario: A click on a box selects the note
- **WHEN** a note shows an empty box and the user clicks the box without Ctrl or Cmd
- **THEN** the note is selected, and the box stays empty

#### Scenario: A box in a locked note
- **WHEN** a note with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

### Requirement: What the pointer shows on a box
Resting the pointer on a box that can be ticked SHALL show a hand and a tooltip that says whether
the click ticks or unticks it, and which click that is.

#### Scenario: The tooltip of a box
- **WHEN** a note shows an empty box and the user rests the pointer on it with Select active
- **THEN** the pointer is a hand, and a tooltip shows "Tick" and Ctrl+click
