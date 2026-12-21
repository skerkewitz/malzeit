# inspector Delta

## ADDED Requirements

### Requirement: Locked objects in the inspector
While the selection is locked, the inspector SHALL say so and offer Unlock in place of the
selection's style, diagram, image and Tidy up.

#### Scenario: Unlock in the inspector
- **WHEN** a locked rectangle is selected and the user clicks Unlock in the inspector
- **THEN** the inspector shows the rectangle's colours again, and it can be moved
