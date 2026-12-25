## ADDED Requirements

### Requirement: A text at an angle
While a text at an angle is written, it SHALL be upright in its field, about its middle and at the size it has, and go back to its
angle when writing ends. When its words, its size, its font or its width change, its upper left corner as seen in its own
upright directions SHALL stay where it is on the board, so that a label grows along itself.

#### Scenario: Write in a text that runs upwards
- **WHEN** the user double-clicks a text at 270°
- **THEN** its field is upright at the middle of the text, and after Escape the text is at 270° again

#### Scenario: A label grows along itself
- **WHEN** a text runs upwards beside a table and the user writes another word at its end
- **THEN** its lower end on the board and the distance to the table are as before, and it reaches further up
