## MODIFIED Requirements

### Requirement: Room boards kept apart
While the user is in a room, the browser SHALL keep the room's board as it changes, apart from
the user's own board, which SHALL stay as it was before the user shared or joined. Opening
malzeit at its own address, and leaving a room, SHALL show the user's own board. What malzeit
does with the kept copy of a room's board when the room is gone is in "A room that is gone" in
`rooms`.

#### Scenario: Own board untouched
- **WHEN** Anna has a stroke on her own board, joins a room where Stefan draws a rectangle, and then opens malzeit's own address in a new tab
- **THEN** the new tab shows Anna's stroke and no rectangle

#### Scenario: Room copy kept
- **WHEN** Anna is in a room with a note "API" and the server stops
- **THEN** the browser has kept the room's board with the note "API"
