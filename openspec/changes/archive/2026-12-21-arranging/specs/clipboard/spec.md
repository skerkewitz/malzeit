# clipboard Delta

## ADDED Requirements

### Requirement: Copies keep their groups
Pasted and duplicated objects SHALL be in groups of their own, as their originals were, for every
group that was copied whole; a group copied in part SHALL be left out. Copies SHALL NOT be locked.

#### Scenario: Duplicate a group
- **WHEN** a group of a rectangle and a note is selected, the user presses Ctrl+D and then clicks the copy of the note
- **THEN** the copies of both are selected, and the originals are not

#### Scenario: Paste a locked object
- **WHEN** a locked note is selected, the user copies it and pastes it elsewhere
- **THEN** the copy can be moved, and the original is still locked
