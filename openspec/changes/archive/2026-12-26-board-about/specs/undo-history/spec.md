# undo-history Delta

## ADDED Requirements

### Requirement: Description and tags in the history
What is confirmed in the dialog Description and tags SHALL be one change that can be undone. In a room, undo SHALL take back only the
user's own changes of them.

#### Scenario: Undo a description
- **WHEN** the user writes a description, adds two tags, clicks Done and presses Ctrl+Z
- **THEN** the board has no description and no tags, and Ctrl+Y brings all three back

#### Scenario: Undo beside a colleague's tag
- **WHEN** Anna adds the tag "api", Stefan adds "retro" after it, and Anna presses Ctrl+Z
- **THEN** both boards have "retro" and not "api"
