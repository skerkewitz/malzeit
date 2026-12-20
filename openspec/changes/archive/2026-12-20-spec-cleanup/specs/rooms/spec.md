## MODIFIED Requirements

### Requirement: Share the board
The Share button (see "The inspector's header" in `inspector`) SHALL turn the current board into
a new room on the server: the room starts with the board's objects, the page's address changes
to the room's link, which holds a random UUID, and the user is in the room. If the browser knows
no screen name yet, the user SHALL be asked for one first.

#### Scenario: Share a board
- **WHEN** the board has a rectangle and the user clicks Share and enters the name "Stefan"
- **THEN** the address is a room link, and the board still has the rectangle

### Requirement: The people in the room
While the user is in a room, malzeit SHALL show everyone in the room with their colour and name,
the user marked as themselves (where, see "The inspector's header" and "Collapse and expand" in
`inspector`). A person who joins SHALL appear for everyone, and a person who leaves or closes
the page SHALL disappear.

#### Scenario: Someone leaves
- **WHEN** Anna and Stefan are in a room and Anna closes her tab
- **THEN** Stefan's inspector header no longer shows Anna

### Requirement: Leave a room
The Leave button (see "The room link in the inspector" in `inspector`) SHALL take the user out
of the room and back to the board they had before they shared or joined, at malzeit's own
address. The room SHALL go on for the others.

#### Scenario: Leave
- **WHEN** Anna had a stroke on her own board, joins Stefan's room and clicks Leave
- **THEN** Anna's board has her stroke and none of the room's objects, and Stefan's inspector header no longer shows Anna

### Requirement: Start a new room
In a room, New room (see "The menu" in `page-layout` and "The room link in the inspector" in
`inspector`) SHALL ask whether to start a new room, saying that the user leaves the current room
and its board stays for the others. If the user agrees, malzeit SHALL take the user out of the
room, as the others see with Leave, start a new room with an empty board, change the address to
its link, and show the dialog with the link to send. Clearing a room's board for everyone is not
offered.

#### Scenario: A new room for another group
- **WHEN** Anna and Stefan are in a room with a note, and Stefan clicks "New room" and agrees
- **THEN** Stefan is in a new room with an empty board and sees its link to send, and Anna is still in the first room with the note, without Stefan

#### Scenario: Cancel
- **WHEN** Stefan clicks "New room" and cancels the question
- **THEN** Stefan is still in the room with its board

#### Scenario: From the menu
- **WHEN** Stefan is in a room and opens the menu
- **THEN** the menu offers New room instead of New board
