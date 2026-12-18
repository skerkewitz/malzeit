# Spec Delta

## MODIFIED Requirements

### Requirement: History lasts for the page visit
The history SHALL last until the page is reloaded or closed, or until a board is opened from a
file.

#### Scenario: Reload
- **WHEN** the user reloads the page
- **THEN** there is nothing to undo

#### Scenario: Open a file
- **WHEN** the user draws a stroke and then opens a file
- **THEN** there is nothing to undo, and the stroke cannot come back with Ctrl+Z
