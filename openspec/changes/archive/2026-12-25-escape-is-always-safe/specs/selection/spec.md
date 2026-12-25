# Spec Delta

## MODIFIED Requirements

### Requirement: Select all and clear
Ctrl+A (Command+A on macOS) SHALL make the Select tool active and select every object on the
board that is not locked. Escape SHALL clear the selection, or go back from inside a group to the
whole group (see `arranging`), in its place in "The order in which things end" (`giving-up`). Switching to a tool other than Select or Lasso SHALL
clear the selection.

#### Scenario: Select all
- **WHEN** the pen is active and the user presses Ctrl+A
- **THEN** the Select tool is active and every object is selected

#### Scenario: Back to drawing
- **WHEN** objects are selected and the user presses `P`
- **THEN** nothing is selected and the pen is active
