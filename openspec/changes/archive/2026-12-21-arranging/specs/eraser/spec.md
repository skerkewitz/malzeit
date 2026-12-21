# eraser Delta

## ADDED Requirements

### Requirement: The eraser, groups and locked objects
The eraser SHALL pass over locked objects. Of a group it SHALL remove only the objects it touches.

#### Scenario: Erase over a locked shape
- **WHEN** a stroke lies on a locked rectangle and the user drags the eraser over both
- **THEN** the stroke is gone and the rectangle is still there

#### Scenario: Erase one of a group
- **WHEN** two notes are a group and the user clicks one with the eraser
- **THEN** only that note is gone
