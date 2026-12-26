# Spec Delta

## ADDED Requirements

### Requirement: Copies keep their links
In pasted and duplicated objects, a link to an object that was copied with them (see "Links on the board" in `formatted-text`) SHALL lead to its
copy. Any other link SHALL stay as it is, and so SHALL text in code.

#### Scenario: Copy a note with its target
- **WHEN** a note has a link to a frame, and the user selects both and presses Ctrl+D
- **THEN** the link in the new note leads to the new frame, and the one in the first note to the first frame

#### Scenario: Copy a note alone
- **WHEN** a note has a link to a frame, and the user copies the note alone and pastes it on the same board
- **THEN** the link in the copy leads to the same frame
