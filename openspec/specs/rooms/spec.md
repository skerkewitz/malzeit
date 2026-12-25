# rooms Specification

## Purpose
Getting colleagues onto one board: sharing a board as a room, joining it through its link with
a screen name, seeing who is in it, and what happens when a room is left or gone.

## Requirements

### Requirement: Share the board
The Share button (see "The inspector's header" in `inspector`) SHALL turn the current board into
a new room on the server: the room starts with the board's objects, the page's address changes
to the room's link, which holds a random UUID, and the user is in the room. If the browser knows
no screen name yet, the user SHALL be asked for one first.

#### Scenario: Share a board
- **WHEN** the board has a rectangle and the user clicks Share and enters the name "Stefan"
- **THEN** the address is a room link, and the board still has the rectangle

### Requirement: The link to send
After sharing, and from the Share button while in a room, a dialog SHALL show the room's link
with a button to copy it. When the page was opened on the server's own machine, the dialog SHALL
show the link with each network address the server prints for colleagues, in the server's order,
instead of `localhost`.

#### Scenario: Copy the link
- **WHEN** the user has shared the board
- **THEN** the dialog shows the room's link, and its button puts the link on the clipboard

#### Scenario: Link for colleagues
- **WHEN** the user opened malzeit at `http://localhost:8080/` on a server whose network address is 192.168.1.20, and shares
- **THEN** the dialog shows a link that starts with `http://192.168.1.20:8080/`

#### Scenario: Share again in a room
- **WHEN** the user is in a room and clicks Share
- **THEN** the dialog with the room's link opens, and no new room is made

### Requirement: Join through the link
Opening a room link SHALL ask for a screen name, filled in with the name the browser
remembers, and then show the room's board as it is at that moment, at the view that shows all
of it. The user SHALL be able to draw at once. The browser SHALL remember the name for the
next room.

#### Scenario: Join a room
- **WHEN** Stefan's room has a note "API" and Anna opens the link and enters "Anna"
- **THEN** Anna's board shows the note "API", and Stefan's row of people shows Anna

#### Scenario: Name remembered
- **WHEN** Anna has joined a room as "Anna" before and opens another room link
- **THEN** the name field already holds "Anna"

### Requirement: Screen names and colours
A screen name SHALL be one to 40 characters, not only spaces. Two people MAY use the same
name. Each person in a room SHALL get a colour of their own, different from the colours of the
others in the room as long as fewer than nine people are in it.

#### Scenario: Two people named alike
- **WHEN** two people join the same room as "Tom"
- **THEN** both are in the room, each with a different colour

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

### Requirement: A room that is gone
When a room link leads to no room, because the server was restarted, the room stood empty
until the server removed it (see "Empty rooms expire" and "A limit on the number of rooms" in
`room-server`), or the link is wrong, malzeit SHALL say that the room is gone. If the browser has
kept a copy of that room's board, malzeit SHALL offer to share that copy as a new room; it
SHALL also offer to go to the user's own board.

#### Scenario: Server restarted
- **WHEN** Stefan was in a room with a note "API", the server is restarted, and Stefan reloads the page
- **THEN** malzeit says the room is gone, and sharing the kept copy gives a new room whose board has the note "API"

#### Scenario: Room expired
- **WHEN** Stefan was in a room with a note "API", left it, and opens its link after the server removed the room
- **THEN** malzeit says the room is gone, and sharing the kept copy gives a new room whose board has the note "API"

### Requirement: Losing the connection
When the connection to the server drops, malzeit SHALL say so, SHALL let the user go on
drawing, and SHALL send the user's changes when the connection is back, after which the board
SHALL hold everyone's changes. If the room is gone by then, malzeit SHALL treat it as a room
that is gone, with the user's changes in the kept copy. An event stream the server closed
because the browser did not keep up (see "A stream that does not keep up is closed" in
`room-server`) SHALL count as such a drop.

#### Scenario: Short drop
- **WHEN** Anna's connection drops for ten seconds, she draws a stroke meanwhile, and Stefan draws a rectangle
- **THEN** once Anna is connected again, both boards have the stroke and the rectangle

#### Scenario: The server closes the stream
- **WHEN** the server closes Anna's event stream because her browser did not keep up, Stefan draws a rectangle, and Anna draws a stroke
- **THEN** Anna's browser connects again by itself, and both boards have the stroke and the rectangle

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

### Requirement: A server without a free room
When the server refuses a new room because every room it can hold has someone in it (see "A
limit on the number of rooms" in `room-server`), malzeit SHALL say in a message that the server has
no free room because every room is in use, and the board SHALL stay as it was, not shared.

#### Scenario: Share on a full server
- **WHEN** every room the server can hold has someone in it, and Anna, whose board has a rectangle, clicks Share
- **THEN** a message says that the server has no free room, the address is still malzeit's own, and Anna's board has the rectangle

#### Scenario: A room becomes free
- **WHEN** Anna's share was refused, the people of one room leave it, and Anna clicks Share again
- **THEN** Anna's board is shared as a new room

### Requirement: A room that uses a newer malzeit
When the server refuses the user's browser because the room uses a newer malzeit, or takes it
out of the room for that reason (see "A room's malzeit version" in `room-server`), malzeit SHALL
say so in a dialog in plain words with a button that reloads the page. The browser SHALL keep
its copy of the room's board, as for a room that is gone.

#### Scenario: A newer colleague joins
- **WHEN** Anna is in a room with a note "API", and someone joins it with a newer malzeit
- **THEN** Anna sees a dialog that says the room uses a newer malzeit, with a button that reloads the page, and the browser has kept the board with the note "API"

#### Scenario: Reload
- **WHEN** Anna sees that dialog and clicks its button
- **THEN** the page loads again at the room's link

### Requirement: A board too large to share
When the server refuses a new room because the board is too large for a room (see the server's
"Limits on a room's board" and "Room messages are checked"), a message SHALL say that the board
is too large to share, and the board SHALL stay as it was, not shared.

#### Scenario: Sharing a board over the limit
- **WHEN** the board holds 25,000 objects and the user clicks Share
- **THEN** a message says the board is too large to share, and the address is not a room link

### Requirement: A large board can be shared
A board of nine 4K screens full of handwriting, about 4,000 objects and 700,000 pen points,
SHALL be within the limits for sharing it as a room and for a room's board (see the server's
"Limits on a room's board" and "Room messages are checked").

#### Scenario: Nine screens of handwriting
- **WHEN** the user's board has nine 4K screens full of handwriting and the user clicks Share
- **THEN** the board is shared as a new room, and everyone who joins sees every stroke

### Requirement: The short link to send
On a server with short links on (see "The options for short links" in `server`), the link dialog
SHALL show the room's short link under the room link, with a button of its own that copies it.
The room link SHALL show without waiting for the short one. When there is no short link, the dialog
SHALL show the room link alone and no error.

#### Scenario: A short link to read out
- **WHEN** the user shares a board on a server with short links on, opened under a name colleagues can reach
- **THEN** the dialog shows the room's link and under it a short link of is.gd, each with a button that copies it, and whoever joins sees the same short link

#### Scenario: No short link to be had
- **WHEN** the user shares a board on a server with short links on, and is.gd refuses
- **THEN** the dialog shows the room's link alone, and no message appears

### Requirement: When no short link is asked for
On a server with short links off, the page SHALL NOT ask for a short link. A page opened at
`localhost` or another address that leads only to its own machine SHALL NOT ask for one either,
since that address is of no use to colleagues.

#### Scenario: Short links are off
- **WHEN** the user shares a board on a server started without the options for short links
- **THEN** the dialog shows the room's link alone, and the page has not asked for a short one

### Requirement: Too many rooms waiting to be joined
When the server refuses a new room because too many rooms wait to be joined (see "Which room gives
way" in `room-server`), the message SHALL say that, and to try again in a minute, and the board SHALL
stay as it was, not shared. malzeit SHALL tell this from a server whose rooms are all in use by the
reason the server names (see "Why there is no room for programs" in `room-server`).

#### Scenario: Too many rooms waiting to be joined
- **WHEN** the server can hold 100 rooms and holds only ten, made in the last minute, that nobody has joined, and Anna, whose board has a rectangle, clicks Share
- **THEN** a message says that too many new rooms are waiting to be joined and to try again in a minute, the address is still malzeit's own, and Anna's board has the rectangle
