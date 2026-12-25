## ADDED Requirements

### Requirement: Boxes without an outline in the source
A box without an outline SHALL have its fill in the source and no line, and no fill either when it has none.

#### Scenario: A box without an outline is converted
- **WHEN** a light blue box without an outline and a box with a text alone are converted
- **THEN** the diagram shows the first light blue without a line around it, and of the second only the text
