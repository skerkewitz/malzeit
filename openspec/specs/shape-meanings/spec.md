# shape-meanings Specification

## Purpose

Shapes that say what they stand for: seven meanings, such as step, decision or system, each with a form
of its own, and when a shape has one. A meaning is optional; the plain shapes are in `shape-tools`.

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
Wherever the kind of a shape can be chosen, the shapes SHALL stand in three groups: "What happens" with
start / end, step and decision; "What exists" with person, system, data store and document; and "Plain
shapes". The tool's row and the quick bar's menu SHALL show the names of the seven.

#### Scenario: The row of the shape tool
- **WHEN** the user presses R
- **THEN** the row shows the three groups with their headings, and the rectangle under "Plain shapes" is pressed

#### Scenario: A meaning at the end of an arrow
- **WHEN** the user drags an arrow from a dot of a step to the empty board and picks Decision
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
