## ADDED Requirements

### Requirement: What is selected
With something selected, the inspector's heading SHALL say what it is. One object SHALL go by its kind, a shape by
the name the chooser has for it, and a connector as Arrow when it has a head, else Line. Several objects of one kind
SHALL be counted with its name, such as "3 sticky notes", and mixed ones as "5 objects", with each kind and its
number in the tooltip and for screen readers.

#### Scenario: One object
- **WHEN** the user selects a sticky note and then a rectangle
- **THEN** the heading says Sticky note and then Rectangle

#### Scenario: A line that gets a head
- **WHEN** a line without heads is selected and the user picks an arrow as its end
- **THEN** the heading changes from Line to Arrow

#### Scenario: Several of one kind
- **WHEN** the user selects three sticky notes
- **THEN** the heading says "3 sticky notes", and shows no ID

#### Scenario: Mixed objects
- **WHEN** the user selects a rectangle and two sticky notes
- **THEN** the heading says "3 objects", and its tooltip "2 sticky notes, 1 rectangle"

#### Scenario: A locked object is named too
- **WHEN** the user selects a locked sticky note
- **THEN** the heading says Sticky note, and that it is locked

### Requirement: The type of a diagram
A Mermaid diagram SHALL be named by its type, such as "Flowchart (Mermaid)", also for types the toolbar does not
offer, so that it is told apart from a drawing made of shapes. The type SHALL be read from the source after its
settings, directives and comments. Where it cannot be read, the name SHALL be "Mermaid diagram".

#### Scenario: A Mermaid diagram
- **WHEN** the user selects a sequence diagram whose source starts with settings and a comment, and then one whose type Mermaid does not know
- **THEN** the heading says "Sequence diagram (Mermaid)" and then "Mermaid diagram"

### Requirement: The short ID
For one selected object the heading SHALL show the first eight characters of its ID as a button that copies them,
also on a page that is no secure context. After that the button SHALL say Copied for a moment, and never for another
object. The tool for coding agents takes these characters as the object's name (see `room-agent`).

#### Scenario: Copy the ID
- **WHEN** one object is selected and the user clicks its ID
- **THEN** the clipboard holds the eight characters, the button says Copied, and keys still go to the board

#### Scenario: Another object after copying
- **WHEN** the user copies the ID of a rectangle and at once selects another one
- **THEN** the heading shows the ID of the other one, not Copied

## MODIFIED Requirements

### Requirement: Collapse all groups
In the heading, beside what is selected or the active tool, one button SHALL collapse all groups, also those that do not show now,
such as Line while a shape is selected. Once every group in sight that can collapse is collapsed, the button SHALL
offer to expand all groups instead. Without a group in sight that can collapse there SHALL be no button.

#### Scenario: Collapse all and expand all
- **WHEN** a rectangle is selected, the user presses Collapse all and then selects an arrow
- **THEN** Line and Text of the arrow are collapsed, and Expand all opens them and the groups of the rectangle

#### Scenario: Collapse the last open group
- **WHEN** an arrow is selected and the user collapses Line and then Text
- **THEN** the button offers Expand all
