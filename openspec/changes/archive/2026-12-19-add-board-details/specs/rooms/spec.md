# Spec Delta

## ADDED Requirements

### Requirement: Start a new room
In a room, the inspector's "New room" button SHALL ask whether to start a new room, saying that
the user leaves the current room and its board stays for the others. If the user agrees,
malzeit SHALL take the user out of the room, as the others see with Leave, start a new room with an empty
board, change the address to its link, and show the dialog with the link to send. Clearing a
room's board for everyone is not offered.

#### Scenario: A new room for another group
- **WHEN** Anna and Stefan are in a room with a note, and Stefan clicks "New room" and agrees
- **THEN** Stefan is in a new room with an empty board and sees its link to send, and Anna is still in the first room with the note, without Stefan

#### Scenario: Cancel
- **WHEN** Stefan clicks "New room" and cancels the question
- **THEN** Stefan is still in the room with its board
