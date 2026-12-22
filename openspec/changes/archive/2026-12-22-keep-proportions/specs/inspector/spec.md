## ADDED Requirements

### Requirement: Keep proportions in the inspector
When the selection holds shapes, images or notes and is not locked, the inspector SHALL show a
Size section with a Keep proportions checkbox: ticked when all of them keep their proportions,
clear when none does, and mixed otherwise. Ticking or clearing it SHALL switch the setting for all
of them as one change, which Ctrl+Z undoes, and SHALL leave other selected objects as they are.

#### Scenario: Keep proportions for two objects
- **WHEN** a rectangle, a note and a pen stroke are selected and the user ticks Keep proportions
- **THEN** the rectangle and the note keep their proportions, nothing changes size, and Ctrl+Z switches it off for both again

#### Scenario: A pasted image
- **WHEN** the user pastes a screenshot and selects it
- **THEN** the inspector shows Keep proportions ticked

#### Scenario: Mixed
- **WHEN** a square and a rectangle are selected
- **THEN** the Keep proportions checkbox shows mixed, and ticking it makes both keep their proportions
