# Spec Delta

## ADDED Requirements

### Requirement: Giving up a drag on the overview map
Escape during a drag on the overview map (see `overview-map`) SHALL put the view back to where it was at the press, and leave the overview map open and the selection as it is. Until the
button is up, moving on SHALL do nothing.

#### Scenario: Give up a drag on the overview map
- **WHEN** a note is selected, and the user drags on the overview map, presses Escape, moves on and lets go
- **THEN** the view is where it was before the press, the map still shows, and the note is still selected
