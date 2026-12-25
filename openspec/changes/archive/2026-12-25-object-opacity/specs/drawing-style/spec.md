## ADDED Requirements

### Requirement: New objects are not faded
New objects SHALL have an opacity of 100%, whatever was set last, also a shape or note added from a dot of a faded one.

#### Scenario: The next object shows in full
- **WHEN** a rectangle is selected, the user sets its opacity to 40% and draws another one
- **THEN** the other one has 100%
