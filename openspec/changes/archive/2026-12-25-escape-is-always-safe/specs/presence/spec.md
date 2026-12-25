# Spec Delta

## MODIFIED Requirements

### Requirement: Follow a person
Clicking a person in the row of people SHALL follow them: the user's view SHALL pan and zoom so
that the board shows everything that person sees, centred, also as
they pan and zoom. The row SHALL mark the person being followed. Following SHALL stop
when the user pans or zooms, clicks the person again, follows someone else, or presses Escape with nothing else
left to end (see `giving-up`), or the person leaves the room. Following SHALL NOT stop the user from drawing.

#### Scenario: Follow Stefan
- **WHEN** Anna clicks Stefan in the row and Stefan then zooms into a note
- **THEN** Anna's view zooms in with Stefan's and shows the note as Stefan sees it

#### Scenario: Look away
- **WHEN** Anna follows Stefan and turns the mouse wheel
- **THEN** Anna's view zooms at her pointer, following stops, and Stefan's next pan does not move Anna's view

#### Scenario: Escape stops following
- **WHEN** Anna follows Stefan with the lasso active and an object selected, and presses Escape three times
- **THEN** the selection is cleared, then Select is active, then following stops, and Stefan's next pan does not move Anna's view
