## MODIFIED Requirements

### Requirement: Ticking a box
With Select or Lasso active, Ctrl+click or Cmd+click on a box in a note, shape, text or connector with Markdown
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

### Requirement: Which boxes can be ticked
A box in a locked object SHALL NOT be ticked; one in a grouped object SHALL. Of a connector, the
boxes in all three texts count (see "Links and boxes in a connector's texts" in `connector-text`).

#### Scenario: A box in a locked note
- **WHEN** a note with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty

#### Scenario: A box in a locked text
- **WHEN** a text with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty
