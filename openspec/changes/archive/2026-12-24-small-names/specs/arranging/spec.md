# arranging

## ADDED Requirements

### Requirement: Frames are not grouped
Ctrl+G and Group SHALL leave selected frames out of the group they make of the others, and a notice SHALL say that
frames cannot be grouped and were left out. With frames and fewer than two other objects or groups selected, nothing
SHALL be grouped, and the notice SHALL say why. The selection SHALL stay as it is.

#### Scenario: Group with a frame
- **WHEN** a frame and two notes beside it are selected and the user presses Ctrl+G
- **THEN** the two notes are a group without the frame, and a notice says that frames cannot be grouped and the frame was left out

#### Scenario: Nothing to group but frames
- **WHEN** the user presses Ctrl+G with a frame and a note selected, and then with two frames
- **THEN** nothing is grouped, and a notice says both times that frames cannot be grouped

## MODIFIED Requirements

### Requirement: Group and ungroup
Ctrl+G (Command for Ctrl on macOS, here and below) and Group SHALL make one group of the selected
objects and groups, when there are at least two, not counting frames (see "Frames are not grouped"); groups
inside it SHALL stay groups. Ctrl+Shift+G and Ungroup SHALL take each selected group apart into what it was made of, leaving the groups
inside it. Neither SHALL change how the board looks or what is selected. A group of which only one
object is left SHALL count as that object alone.

#### Scenario: Group two objects
- **WHEN** a rectangle and a note are selected, the user presses Ctrl+G, clicks on empty space and then clicks the note
- **THEN** both are selected, and a drag of the note moves both

#### Scenario: A group in a group
- **WHEN** the user groups two rectangles, groups that group with a note, and then presses Ctrl+Shift+G
- **THEN** a click on the note selects the note alone, and a click on one rectangle selects both

#### Scenario: One member left
- **WHEN** two notes are a group and one of them is erased
- **THEN** a click on the other selects it, and Ungroup is not offered
