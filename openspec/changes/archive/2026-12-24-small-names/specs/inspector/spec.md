# inspector

## MODIFIED Requirements

### Requirement: What is selected
With something selected, the inspector's heading SHALL say what it is. One object SHALL go by its kind, a shape by
the name the chooser has for it, and a connector as Arrow when it has a head, else Line. Several objects of one kind
SHALL be counted with its name, such as "3 notes", and mixed ones as "5 objects", with each kind and its
number in the tooltip and for screen readers.

#### Scenario: One object
- **WHEN** the user selects a note and then a rectangle
- **THEN** the heading says Note and then Rectangle

#### Scenario: A line that gets a head
- **WHEN** a line without heads is selected and the user picks an arrow as its end
- **THEN** the heading changes from Line to Arrow

#### Scenario: Several of one kind
- **WHEN** the user selects three notes
- **THEN** the heading says "3 notes", and shows no ID

#### Scenario: Mixed objects
- **WHEN** the user selects a rectangle and two notes
- **THEN** the heading says "3 objects", and its tooltip "2 notes, 1 rectangle"

#### Scenario: A locked object is named too
- **WHEN** the user selects a locked note
- **THEN** the heading says Note, and that it is locked
