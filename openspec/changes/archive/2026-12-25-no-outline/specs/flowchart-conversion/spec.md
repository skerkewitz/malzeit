## ADDED Requirements

### Requirement: Boxes without a line
A box whose stroke the source sets to none or transparent SHALL become a shape without an outline when it has a fill or a
text, without a message.

#### Scenario: A stroke of none
- **WHEN** the user converts a flowchart with a `style` with the fill #ffd8a8 and the stroke none
- **THEN** the shape is filled with #ffd8a8 and has no outline, and no message appears
