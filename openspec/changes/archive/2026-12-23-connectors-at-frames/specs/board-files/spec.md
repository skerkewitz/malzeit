# board-files Specification Delta

## ADDED Requirements

### Requirement: Ends at frames and crosses in a file
A file SHALL hold that an end of a connector sticks to a frame, and a cross as a head. The same SHALL hold on
the clipboard, in what the browser keeps, and in a room. Connectors of a file saved before format version 17
SHALL open as they were, stuck to no frame.

#### Scenario: An arrow at a frame comes back
- **WHEN** the user saves a board with an arrow stuck to a frame with a cross at its end, opens the file again and moves the frame
- **THEN** the arrow has its cross and its end moves with the frame

#### Scenario: Copy a frame with an arrow to it
- **WHEN** a frame holds a rectangle with an arrow from it to the frame's edge, and the user copies and pastes the frame
- **THEN** the pasted arrow sticks to the pasted rectangle and the pasted frame
