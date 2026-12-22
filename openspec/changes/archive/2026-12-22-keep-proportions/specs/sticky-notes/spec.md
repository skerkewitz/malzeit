## ADDED Requirements

### Requirement: Notes and kept proportions
A new note SHALL NOT keep its proportions, so that it can be resized freely as before. A note
whose Keep proportions is switched on (see `inspector`) SHALL keep them (see "Keep proportions"
in `move-and-resize`).

#### Scenario: A square note stays square
- **WHEN** a note that keeps its proportions is selected and the user drags its bottom right handle 100 pixels right
- **THEN** the note is still square, and its text fits it again
