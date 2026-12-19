# Spec Delta

## MODIFIED Requirements

### Requirement: The view after opening
After a file is opened, the view SHALL show all its objects, centred, at the zoom that fits
them into the canvas with a margin but not above 100%. An empty board SHALL be shown at 100%
around the origin.

#### Scenario: A small board
- **WHEN** the user opens a file with one note
- **THEN** the note is in the middle of the canvas at 100%

#### Scenario: A large board
- **WHEN** the user opens a file whose objects span four times the canvas's width
- **THEN** all objects are visible and the zoom is below 100%
