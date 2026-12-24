## ADDED Requirements

### Requirement: Late arrivals in the history
What is ready late (see `clipboard`) SHALL be a change of its own, also when it comes while the user drags or writes.
Undoing one of the two SHALL leave the other.

#### Scenario: Undo what was written when pasted text arrived
- **WHEN** the user pastes "two words", writes a note while the text arrives, finishes the note and undoes
- **THEN** the note is gone and the text stays, and undoing once more takes the text away
