## ADDED Requirements

### Requirement: Image changes in the history
Adding images by one paste or one drop SHALL be one change that can be undone. Changing an
image's name or description SHALL be one change from the first change in the field until the
field is left.

#### Scenario: Undo a paste
- **WHEN** the user pastes a screenshot and undoes
- **THEN** the image is gone

#### Scenario: Undo a name
- **WHEN** the user types a name for an image, leaves the field and undoes
- **THEN** the image has no name
