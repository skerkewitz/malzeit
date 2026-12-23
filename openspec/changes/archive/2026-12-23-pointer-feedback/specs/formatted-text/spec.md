## MODIFIED Requirements

### Requirement: Opening a link
With Select or Lasso active, Ctrl+click or Cmd+click on a link SHALL open its address in a new
tab, which cannot reach malzeit's page, and SHALL leave the selection and the board as they
were. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a link SHALL do what they do on the rest of the object. Resting the pointer on a link SHALL show a
tooltip with the address and the click that opens it, and a hand while Ctrl or Cmd is held.

#### Scenario: Open a link
- **WHEN** a note with Markdown on shows "plan" from "[plan](https://example.com/plan)", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab, and the selection does not change

#### Scenario: A click on a link selects the note
- **WHEN** a note shows the link "plan" and the user clicks "plan" without Ctrl or Cmd
- **THEN** the note is selected, and no tab opens

#### Scenario: The address of a link
- **WHEN** a note shows the link "plan" to "https://example.com/plan" and the user rests the pointer on "plan" with Select active
- **THEN** a tooltip shows "https://example.com/plan" and Ctrl+click, and the pointer is a hand once the user holds Ctrl

### Requirement: Ticking a box
With Select or Lasso active, Ctrl+click or Cmd+click on a box in a note, shape or text with Markdown
on SHALL tick it, or untick a ticked one, without opening the object and without changing the
selection. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a box SHALL do what they do on the rest of the object.

#### Scenario: Tick a box
- **WHEN** a note shows an empty box before "slides", Select is active and the user Ctrl+clicks the box
- **THEN** the box is ticked, the note's text holds "- [x] slides", and the selection does not change

#### Scenario: Untick a box
- **WHEN** a note shows a ticked box before "room" and the user Ctrl+clicks the box
- **THEN** the box is empty

#### Scenario: A click on a box selects the note
- **WHEN** a note shows an empty box and the user clicks the box without Ctrl or Cmd
- **THEN** the note is selected, and the box stays empty

#### Scenario: Tick a box in a text
- **WHEN** a text shows an empty box before "slides", Select is active and the user rests the pointer on the box and Ctrl+clicks it
- **THEN** the tooltip "Tick" shows before the click, with a hand once Ctrl is held, and after it the box is ticked and the selection does not change

### Requirement: What the pointer shows on a box
Resting the pointer on a box that can be ticked SHALL show a tooltip that says whether the click
ticks or unticks it, and which click that is, and a hand while Ctrl or Cmd is held.

#### Scenario: The tooltip of a box
- **WHEN** a note shows an empty box and the user rests the pointer on it with Select active
- **THEN** a tooltip shows "Tick" and Ctrl+click, and the pointer is a hand once the user holds Ctrl
