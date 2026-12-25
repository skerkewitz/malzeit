# arranging Specification

## Purpose

Keeping a growing sketch in order: objects that belong together move as one group, a shape goes in
front of or behind others whenever it was drawn, and a lock keeps an object still while people work
on top of it.

## Requirements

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

### Requirement: A group is picked as one
A click on an object in a group SHALL pick the whole group, and so SHALL Shift with a click; a box
or lasso SHALL pick a group only when all of it is inside. A picked group SHALL be moved, resized,
restyled, copied, exported and deleted as several selected objects are.

#### Scenario: A box around a part
- **WHEN** the user drags a box around one of the two objects of a group
- **THEN** nothing is selected

### Requirement: Inside a group
A double-click on an object in a group SHALL go one group further in and pick the object, or the
group it is in there. While something is picked inside a group, a dashed group border SHALL show around that
group, and clicks on its other objects SHALL pick within it. Escape SHALL go back from inside a
group to the whole group. A click outside the group SHALL leave it.

#### Scenario: Into a group
- **WHEN** a rectangle and a note are a group and the user double-clicks the note, then double-clicks it again
- **THEN** after the first double-click the note alone is selected, and after the second it is open for writing

#### Scenario: Change one member
- **WHEN** the user has double-clicked a rectangle of a group and clicks another rectangle of it and picks red
- **THEN** only the second rectangle is red, and the group is still a group

#### Scenario: Back out with Escape
- **WHEN** one object of a group is selected and the user presses Escape twice
- **THEN** after the first Escape the whole group is selected, and after the second nothing

### Requirement: Front and back
Page Up and Bring to front SHALL put the selected objects above all others, Page Down and Send to
back below all others. Shift+Page Up and Bring forward SHALL put them above the next object that
overlaps one of them, Shift+Page Down and Send backward below the next one under them that does.
Several selected objects SHALL keep their order among themselves. With frames, see "The drawing
order in frames" in `frames`. Where nothing would change, the
command SHALL do nothing.

#### Scenario: Bring to front
- **WHEN** a filled rectangle was drawn before a filled ellipse that covers a part of it, and the user selects the rectangle and presses Page Up
- **THEN** the rectangle covers the ellipse

#### Scenario: Send to back
- **WHEN** the ellipse of that board is selected and the user presses Page Down
- **THEN** the rectangle covers the ellipse

#### Scenario: One step
- **WHEN** three filled shapes that overlap were drawn one after the other, with a note elsewhere drawn after the first, and the user selects the first and presses Shift+Page Up
- **THEN** it is above the second shape and below the third

#### Scenario: A group keeps its order
- **WHEN** a group of a rectangle and a text on it is brought to the front
- **THEN** both are above every other object, and the text is still on the rectangle

### Requirement: New objects go on top
An object that is drawn, written, pasted or duplicated SHALL be above every object on the board,
also above those brought to the front. In a frame that has a place of its own in the order it SHALL be
above everything in that frame. A new frame SHALL lie below (see "The drawing order in frames" in `frames`).

#### Scenario: Draw over what is in front
- **WHEN** a filled rectangle was brought to the front and the user draws a filled ellipse over it
- **THEN** the ellipse covers the rectangle

### Requirement: Lock and unlock
Ctrl+Shift+L and Lock SHALL lock the selected objects, and for locked ones Ctrl+Shift+L and Unlock
SHALL unlock them. An object in a group SHALL be locked and unlocked with the whole outermost
group. The locked objects SHALL stay selected.

#### Scenario: Lock and unlock with the key
- **WHEN** a rectangle is selected and the user presses Ctrl+Shift+L, drags the rectangle, presses Ctrl+Shift+L with it selected again, and drags it again
- **THEN** the first drag leaves it where it is, and the second moves it

#### Scenario: Lock a group
- **WHEN** a group is selected and the user presses Ctrl+Shift+L
- **THEN** a drag of either of its objects leaves both where they are

### Requirement: Locked objects stay as they are
A locked object SHALL NOT be moved, resized, restyled, written in, erased, deleted, grouped or put
in another place in the drawing order. It SHALL go along when its frame is moved (see `frames`). Connectors SHALL stick to locked objects as to others, and an
end stuck to a moved object SHALL follow it also on a locked connector.

#### Scenario: Select all and delete
- **WHEN** one of three notes is locked and the user presses Ctrl+A and Delete
- **THEN** only the locked note is left

#### Scenario: A locked note is not written in
- **WHEN** the user double-clicks a locked note, and then clicks it with the note tool
- **THEN** it does not open for writing

### Requirement: Picking locked objects
A box, a lasso, Ctrl+A and Shift with a click SHALL pass locked objects over, a press on one SHALL
count as a press on what is under it, and a drag on one SHALL draw a box. A click where no other
object is under the pointer SHALL select the locked object alone, or its group, with a frame without
handles, so that it can be unlocked.

#### Scenario: Draw on a locked picture
- **WHEN** a large filled rectangle is locked, two notes lie on it, and the user drags a box around the notes that starts on the rectangle
- **THEN** the two notes are selected, and the rectangle is not

#### Scenario: Click a locked object
- **WHEN** the user clicks a locked filled rectangle where nothing else is
- **THEN** it is selected without handles, and its quick bar offers Unlock and no colours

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

### Requirement: Ungroup a faded group
Ungroup SHALL multiply the opacity of the group (see `object-opacity`) into that of each object and group it was made of. As they
then fade one by one, they can show through each other.

#### Scenario: Nested groups fade on
- **WHEN** a group of 50% holds a note of 50% and a group of two rectangles, and the user presses Ctrl+Shift+G
- **THEN** the note has 25%, and the group of the rectangles 50%
