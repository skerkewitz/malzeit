## ADDED Requirements

### Requirement: Look up the meanings
What shapes mean in the menu SHALL open a dialog with each of the seven meanings and each of the seven words
for arrows, each with an example drawn as on the board and a sentence that says what it stands for, and with
the rule that an arrow starts at whoever acts. Escape and Close SHALL close it and leave the board as it was.

#### Scenario: Open the help
- **WHEN** the user chooses What shapes mean in the menu
- **THEN** the dialog shows seven shapes and seven words, each with a drawn example and a sentence, and "The arrow starts at whoever acts"

#### Scenario: Close the help
- **WHEN** a rectangle is selected, the help is open and the user presses Escape
- **THEN** the dialog is gone, and the rectangle is still there and selected

#### Scenario: The help in a small window
- **WHEN** the window is 600 pixels wide and 500 high and the help is open
- **THEN** Close is in the window, and the explanations scroll

### Requirement: Meanings in tooltips
Where a shape with a meaning is a button with a tooltip, the tooltip's second line SHALL be the sentence of the
help.

#### Scenario: What a data store is
- **WHEN** the shape tool is active and the pointer rests on Data store in its row
- **THEN** the tooltip shows "Data store" and "Where data is kept"

### Requirement: Insert a legend
Insert legend, in the menu and in the help, SHALL add a legend 40 units below everything on the board: a title
and a row for each meaning a shape has and each of the seven words that is the text on the line of a connector
with a head, in the order of the choosers, each with a sample and its sentence. The legend SHALL be one group,
one step for undo, and SHALL NOT be selected.

#### Scenario: A legend for what is used
- **WHEN** the board has two steps, a decision and a plain rectangle, with an arrow "yes" from the decision, and the user chooses Insert legend
- **THEN** a group below them shows "Legend", Step, Decision and yes with their sentences, and nothing else

#### Scenario: Undo a legend
- **WHEN** the user inserts a legend and presses Ctrl+Z
- **THEN** the whole legend is gone and the rest of the board is as it was

#### Scenario: Export with a legend
- **WHEN** the user inserts a legend and opens the export dialog
- **THEN** it offers the whole board

#### Scenario: From the help
- **WHEN** the board has a system and the user clicks Insert legend in the help
- **THEN** the dialog closes and the legend is on the board

### Requirement: When there is nothing to explain
Without a meaning or one of the words on the board, Insert legend SHALL add nothing and say so.

#### Scenario: Only plain shapes
- **WHEN** the board has a plain rectangle and the user chooses Insert legend
- **THEN** the board is unchanged and a message says that nothing on it has a meaning yet

### Requirement: A legend is an ordinary group
Once inserted, a legend SHALL NOT change by itself. Its objects SHALL be moved, changed, copied and deleted like
any others.

#### Scenario: Another meaning later
- **WHEN** a legend is on the board and the user draws a person
- **THEN** the legend stays as it is

### Requirement: The legend comes into view
When an inserted legend does not lie at least 40 screen pixels inside the board's area on every side, the
view SHALL show all objects. Otherwise the view SHALL stay.

#### Scenario: A legend below the window
- **WHEN** a system stands at the bottom of the window and the user inserts a legend
- **THEN** the view shows the system and the whole legend

#### Scenario: A legend with room
- **WHEN** a system stands in the upper half of the window and the user inserts a legend
- **THEN** the view stays as it was
