## ADDED Requirements

### Requirement: Words in the connector tool's row
The connector tool's row SHALL also hold the seven words of "Words for a new arrow" (`connector-text`) and
Own…, which does what Enter does there. They SHALL be grey and do nothing while no words are offered.
Their tooltips SHALL say that an arrow starts at whoever acts, or, while grey, what to do first. In a
window too narrow for one line, the row SHALL wrap and stay inside the board's area.

#### Scenario: Grey until an arrow is drawn
- **WHEN** the user picks the connector tool and clicks "reads", and then draws an arrow between two rectangles
- **THEN** the first click changed nothing, and the words are no longer grey after the arrow

#### Scenario: What a word's tooltip says
- **WHEN** words are offered and the pointer rests on "reads"
- **THEN** the tooltip says "The arrow starts at whoever acts: Service reads Database"

#### Scenario: Own word from the row
- **WHEN** words are offered and the user clicks Own… and types "asks"
- **THEN** the arrow shows "asks", and the connector tool is still active

#### Scenario: A word by keyboard
- **WHEN** words are offered, and the user moves the focus to "writes" with Tab and presses Enter
- **THEN** the arrow shows "writes"

#### Scenario: The words in a narrow window
- **WHEN** the board's area is 480 pixels wide and the connector tool is active
- **THEN** all seven words and Own… are inside the board's area and can be clicked

## MODIFIED Requirements

### Requirement: A row of choices for the active tool
While the pen, the shape tool or the connector tool is active, a second row SHALL show below the
toolbar with that tool's choices, picked with one click and the chosen ones pressed. It SHALL
show when the tool is picked, by click, key or the small arrow, and SHALL go away when another
tool is picked. The other tools have no row.

#### Scenario: The row comes and goes
- **WHEN** the user presses R, then V
- **THEN** the shape row shows after R and is gone after V

#### Scenario: The arrow opens the row
- **WHEN** the select tool is active and the user clicks the small arrow beside the connector button
- **THEN** the connector tool is active and its row shows Line, Arrow, the three routes and the words for arrows
