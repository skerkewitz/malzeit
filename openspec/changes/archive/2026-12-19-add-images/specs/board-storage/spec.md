# Spec Delta

## ADDED Requirements

### Requirement: Pictures come back
The browser SHALL keep the pictures of the images on every board it keeps, the user's own
board and the copies of room boards, so that they come back with the board. A picture that no
kept board shows any more SHALL NOT stay in the browser.

#### Scenario: Reload with a screenshot
- **WHEN** the user pastes a screenshot and reloads the page
- **THEN** the image shows the screenshot again

#### Scenario: A room that is gone
- **WHEN** the user was in a room with a colleague's screenshot, the server restarts, and the user shares the kept copy as a new room
- **THEN** the new room's board shows the screenshot
