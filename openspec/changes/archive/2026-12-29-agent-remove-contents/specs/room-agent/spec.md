# Spec Delta

## ADDED Requirements

### Requirement: Remove a group, or a frame with all it holds
One patch SHALL be able to remove a frame with everything in it, or every object of a group, on the board or in one frame, through all levels. A frame
in such a group SHALL leave what it holds, unless the patch asks for its contents too. A locked object among them SHALL refuse the patch and be named, and so
SHALL a group or frame that is not there. The answer, also of a try, SHALL say how many objects go.

#### Scenario: Replace a popup
- **WHEN** the agent removes the group "popup", which has 80 objects, and adds a new one in the same list
- **THEN** the old popup is gone and the new one is there, as one change, and the answer says that 80 objects went

#### Scenario: A frame with a frame in it
- **WHEN** the agent removes a frame with its contents, which are a note and a frame with another note, and takes it back
- **THEN** all four go at once, and after the undo all four are back, each in the frame it was in

#### Scenario: The same name in two frames
- **WHEN** two frames each hold a group "popup" and the agent removes the group in one of them
- **THEN** the group in the other frame stays

#### Scenario: A locked note in the frame
- **WHEN** the agent removes a frame with its contents, one of which is a locked note
- **THEN** nothing is removed, and the tool names the note

### Requirement: What others made is not removed silently
The tool SHALL refuse to remove a group or the contents of a frame when an object among them is not the agent's alone. It SHALL name each with its type, its
text and what is known of who made it so, and say how to remove them all the same. When the agent then says so, they SHALL go, and the answer SHALL name them.

#### Scenario: Stefan's note in the agent's frame goes too
- **WHEN** Stefan puts a note into a frame of the agent, and the agent removes the frame with its contents
- **THEN** nothing is removed, and the tool names the note and Stefan

#### Scenario: Stefan's note may go
- **WHEN** the agent removes that frame again and says that objects of others may go
- **THEN** the frame and the note go, and the answer names Stefan's note

### Requirement: Which objects are the agent's alone
The agent's alone are the objects it added since it joined. One of these SHALL count as somebody else's too once others changed it, by the rule of "What others
did to an added object", until the agent has read that change.

#### Scenario: Stefan wrote in the agent's note
- **WHEN** Stefan writes in a note of the agent's group, and the agent removes the group before it has read that
- **THEN** nothing is removed, and the tool says that Stefan changed the text of the note

#### Scenario: On the board before the agent came
- **WHEN** the agent joins a room, reads the board and removes a group that Stefan drew before
- **THEN** nothing is removed, and the tool says that the agent did not add these objects
