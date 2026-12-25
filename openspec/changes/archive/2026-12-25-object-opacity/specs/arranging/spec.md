## MODIFIED Requirements

### Requirement: Group and ungroup
Ctrl+G (Command for Ctrl on macOS, here and below) and Group SHALL make one group of the selected
objects and groups, when there are at least two, not counting frames (see "Frames are not grouped"); groups
inside it SHALL stay groups. Ctrl+Shift+G and Ungroup SHALL take each selected group apart into what it was
made of. Neither SHALL change what is selected or, but for "Ungroup a faded group", how the board looks. A group
of which only one object is left SHALL count as that object alone.

#### Scenario: Group two objects
- **WHEN** a rectangle and a note are selected, the user presses Ctrl+G, clicks on empty space and then clicks the note
- **THEN** both are selected, and a drag of the note moves both

#### Scenario: A group in a group
- **WHEN** the user groups two rectangles, groups that group with a note, and then presses Ctrl+Shift+G
- **THEN** a click on the note selects the note alone, and a click on one rectangle selects both

#### Scenario: One member left
- **WHEN** two notes are a group and one of them is erased
- **THEN** a click on the other selects it, and Ungroup is not offered

## ADDED Requirements

### Requirement: Ungroup a faded group
Ungroup SHALL multiply the opacity of the group (see `object-opacity`) into that of each object and group it was made of. As they
then fade one by one, they can show through each other.

#### Scenario: Nested groups fade on
- **WHEN** a group of 50% holds a note of 50% and a group of two rectangles, and the user presses Ctrl+Shift+G
- **THEN** the note has 25%, and the group of the rectangles 50%
