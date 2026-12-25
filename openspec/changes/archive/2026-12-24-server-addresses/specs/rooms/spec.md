## MODIFIED Requirements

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

