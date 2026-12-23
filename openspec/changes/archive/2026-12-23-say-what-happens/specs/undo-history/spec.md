## ADDED Requirements

### Requirement: Say whose changes undo takes back
In a room, the tooltips of the undo and the redo button SHALL say that they act only on what the user changed.

#### Scenario: The tooltip of undo in a room
- **WHEN** the pointer rests on the undo button before the board is shared, and then in the room
- **THEN** the tooltip shows only the name and the key first, and then also that only one's own changes are taken back
