## MODIFIED Requirements

### Requirement: Words in the connector tool's row
The connector tool's row SHALL also hold the seven words of "Words for a new arrow" (`connector-text`) and
Own…, which does what Enter does there. They SHALL be grey and do nothing while no words are offered.
Their tooltips SHALL say what the word means and that an arrow starts at whoever acts, or, while grey, what
to do first. In a
window too narrow for one line, the row SHALL wrap and stay inside the board's area.

#### Scenario: Grey until an arrow is drawn
- **WHEN** the user picks the connector tool and clicks "reads", and then draws an arrow between two rectangles
- **THEN** the first click changed nothing, and the words are no longer grey after the arrow

#### Scenario: What a word's tooltip says
- **WHEN** words are offered and the pointer rests on "reads"
- **THEN** the tooltip says "Gets data from what it points at" and "The arrow starts at whoever acts: Service reads Database"

#### Scenario: Own word from the row
- **WHEN** words are offered and the user clicks Own… and types "asks"
- **THEN** the arrow shows "asks", and the connector tool is still active

#### Scenario: A word by keyboard
- **WHEN** words are offered, and the user moves the focus to "writes" with Tab and presses Enter
- **THEN** the arrow shows "writes"

#### Scenario: The words in a narrow window
- **WHEN** the board's area is 480 pixels wide and the connector tool is active
- **THEN** all seven words and Own… are inside the board's area and can be clicked
