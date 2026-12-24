## ADDED Requirements

### Requirement: Frames in frames from the tool
The tool SHALL put a frame into another one as it does any object, and SHALL refuse to put one into itself or
into a frame it holds. When it removes a frame, what that held SHALL belong to the frame around it. It SHALL
give every frame's name, also of one whose title the board does not draw.

#### Scenario: The agent adds a frame in a frame
- **WHEN** the agent adds a frame in a frame that Stefan drew, and he moves his frame
- **THEN** the agent's frame moves along

#### Scenario: A frame into what it holds
- **WHEN** the agent sets the outer of two frames to be in the inner one
- **THEN** the board is unchanged, and the tool says that a frame cannot be in a frame that it holds

#### Scenario: The agent removes an inner frame
- **WHEN** the agent removes a frame that holds a note and is in another frame
- **THEN** the note belongs to the other frame
