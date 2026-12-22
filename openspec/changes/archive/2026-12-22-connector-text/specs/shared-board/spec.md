## ADDED Requirements

### Requirement: Two people at the texts of one connector
In a room, two people SHALL be able to write different texts of one connector at the same time, and
both texts SHALL be kept without asking. Two people who write the same one SHALL be asked as for a note
(see "Asked before a text is replaced"); keeping both SHALL add a copy of the connector.

#### Scenario: Two ends of one arrow
- **WHEN** Anna opens the text at an arrow's start and Stefan the one at its end, Anna writes "1" and finishes, and Stefan writes "n" and finishes
- **THEN** both see "1" at the arrow's start and "n" at its end, and nobody is asked

#### Scenario: Both write on the same arrow
- **WHEN** Anna and Stefan open the text on the line of one arrow, Anna writes "reads" and finishes, and Stefan writes "calls", finishes and keeps his own
- **THEN** Stefan was asked which text to keep, and both see "calls" on the arrow
