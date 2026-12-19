# Spec Delta

## ADDED Requirements

### Requirement: Room boards kept apart
While the user is in a room, the browser SHALL keep the room's board as it changes, apart from
the user's own board, which SHALL stay as it was before the user shared or joined. Opening
malzeit at its own address, and leaving a room, SHALL show the user's own board. The copy of a
room's board SHALL be what malzeit offers to share again when that room is gone.

#### Scenario: Own board untouched
- **WHEN** Anna has a stroke on her own board, joins a room where Stefan draws a rectangle, and then opens malzeit's own address in a new tab
- **THEN** the new tab shows Anna's stroke and no rectangle

#### Scenario: Room copy kept
- **WHEN** Anna is in a room with a note "API" and the server stops
- **THEN** reloading the room link offers to share a copy that has the note "API"
