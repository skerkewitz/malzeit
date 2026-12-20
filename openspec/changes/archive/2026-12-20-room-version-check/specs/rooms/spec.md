## ADDED Requirements

### Requirement: A room that uses a newer malzeit
When the server refuses the user's browser because the room uses a newer malzeit, or takes it
out of the room for that reason (see "A room's malzeit version" in `server`), malzeit SHALL
say so in a dialog in plain words with a button that reloads the page. The browser SHALL keep
its copy of the room's board, as for a room that is gone.

#### Scenario: A newer colleague joins
- **WHEN** Anna is in a room with a note "API", and someone joins it with a newer malzeit
- **THEN** Anna sees a dialog that says the room uses a newer malzeit, with a button that reloads the page, and the browser has kept the board with the note "API"

#### Scenario: Reload
- **WHEN** Anna sees that dialog and clicks its button
- **THEN** the page loads again at the room's link
