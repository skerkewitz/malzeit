# shape-meanings Specification

## Purpose

Shapes that say what they stand for: seven meanings, such as step, decision or system, each with a form
of its own, and when a shape has one; the help that explains them and the words for arrows, and the legend for
a board. A meaning is optional; the plain shapes are in `shape-tools`.

## Requirements

### Requirement: Shapes with a meaning
The shape tool SHALL offer seven shapes by what they stand for, each with a fixed form: start / end, a
rectangle with a radius of 9999; step, a rectangle with a radius of 16; decision, a diamond; person;
system, a rectangle with sharp corners; data store, a cylinder; and document. A shape drawn with one of
them SHALL keep that meaning. A meaning SHALL NOT change the colour, fill or outline style.

#### Scenario: Draw each meaning
- **WHEN** the user picks each of the seven in turn and drags a box
- **THEN** each box is filled by the form of its meaning, in the chosen colour, and the inspector shows that meaning as chosen when the shape is selected

#### Scenario: A plain rectangle stays plain
- **WHEN** the page has loaded and the user presses R and draws a box
- **THEN** a rectangle without a meaning is on the board, and the inspector shows the plain rectangle as chosen

### Requirement: Person and document
A person SHALL be a head above a body with round shoulders, a document a page with a wavy lower edge, each
filling its box. The text of a person SHALL be laid out in the body, that of a document above the wave. No
plain shape SHALL have these forms.

#### Scenario: Text and an arrow
- **WHEN** the user writes "Customer" in a person and draws an arrow from it to a document
- **THEN** the text stands below the head, and the arrow sticks to both and ends at their outlines

### Requirement: Groups in the chooser
Wherever the kind of a shape can be chosen, the shapes SHALL stand in four groups: "What happens" with
start / end, step and decision; "What exists" with person, system, data store and document; "Plain
shapes"; and "More shapes". The tool option bar and the quick bar's menu SHALL show the names of the seven.

#### Scenario: The tool option bar of the shape tool
- **WHEN** the user presses R
- **THEN** the tool option bar shows the four groups with their headings, and the rectangle under "Plain shapes" is pressed

#### Scenario: A meaning at the end of an arrow
- **WHEN** the user drags an arrow from a connect dot of a step to the empty board and picks Decision
- **THEN** a decision is at the arrow's end, open for writing

### Requirement: Give a shape a meaning
Picking a meaning in the quick bar or the inspector while shapes are selected SHALL give them the meaning
and its form, keeping their box, colours, outline style, text and the ends stuck to them. Keep proportions
SHALL be switched off for start / end, step and system, and stay as it is for the others.

#### Scenario: Rectangle to data store
- **WHEN** a red rectangle with the text "orders" is selected and the user picks Data store in the quick bar
- **THEN** it is a red cylinder with the same box and text, and the quick bar shows Data store

### Requirement: A changed form takes the meaning away
Picking a plain shape for a shape with a meaning, or giving it other corners than those of its meaning, SHALL
take the meaning away. Giving it back its old form by hand SHALL NOT bring the meaning back. Moving, resizing
and restyling SHALL keep it.

#### Scenario: Decision to ellipse and back
- **WHEN** a decision is selected and the user picks Ellipse, then Diamond
- **THEN** it is a diamond without a meaning, and the inspector shows the plain diamond as chosen

#### Scenario: Other corners
- **WHEN** a step is selected and the user gives it a radius of 24
- **THEN** it is a rounded box without a meaning

#### Scenario: Resize a step
- **WHEN** the user makes a step twice as wide and fills it light blue
- **THEN** it is still a step

### Requirement: Meanings in a room
Everyone in a room SHALL see the same meaning. A meaning SHALL count only while the shape has the form of
that meaning, so that a meaning and another form picked at the same moment leave a plain shape.

#### Scenario: A pick reaches the others
- **WHEN** Anna turns a rectangle into a system
- **THEN** the shape shows as a system when Ben selects it

#### Scenario: A meaning and a form at the same moment
- **WHEN** a decision's form is changed to an ellipse by a change that did not know of its meaning
- **THEN** the shape shows as a plain ellipse for everyone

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
- **WHEN** the shape tool is active and the pointer rests on Data store in the tool option bar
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

### Requirement: Say that other corners take the meaning away
While a rectangle with a meaning is selected, the tooltips of the corners in the quick bar and of the radius
fields in the inspector SHALL say that other corners take the meaning away.

#### Scenario: The corners of a step
- **WHEN** a step is selected and the pointer rests on Corners in its quick bar, and then the same for a plain rectangle
- **THEN** the first tooltip says that other corners take the meaning away, and the second does not
