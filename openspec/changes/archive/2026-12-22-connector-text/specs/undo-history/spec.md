## ADDED Requirements

### Requirement: One change for a connector's text
Writing one text of a connector, from opening it to closing it, SHALL be one change, and so SHALL
sliding the text along the line, from pressing to releasing. Undoing one SHALL leave the connector's
other texts as they are.

#### Scenario: Undo a connector's text
- **WHEN** the user writes "1" at an arrow's start and "reads" on its line, slides "reads" along the line and presses Ctrl+Z twice
- **THEN** the arrow still shows "1" at its start and has no text on its line
