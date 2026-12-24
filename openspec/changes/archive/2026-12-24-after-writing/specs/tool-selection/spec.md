## MODIFIED Requirements

### Requirement: Back to Select after writing
While Keep the tool is off, Select SHALL become the active tool when the user ends writing with the text
or note tool with Escape or a press on the board. After Escape only the text or note that was written SHALL be selected, after
a press what a click there selects, and on the empty board nothing. Moving the focus to a control SHALL NOT change the tool.

#### Scenario: A note, then Select
- **WHEN** the user places a note, types "hello" and presses Escape
- **THEN** Select is active, the note is selected, and there is no second note

#### Scenario: A new note, then another object
- **WHEN** the user places a note, types "a" and clicks the empty board, and does the same again but clicks a rectangle
- **THEN** Select is active both times, with nothing selected the first time and the rectangle the second, and no click placed a note

#### Scenario: A colour while writing
- **WHEN** the user writes with the text tool and types a colour into the picker's Hex field
- **THEN** the picker stays open, and the text tool is still active
