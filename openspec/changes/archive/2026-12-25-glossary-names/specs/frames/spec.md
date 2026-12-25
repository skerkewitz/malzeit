# Spec Delta

## MODIFIED Requirements

### Requirement: Draw a frame
With the frame tool, a drag SHALL add a frame with the area it covered. The frame SHALL be named
"Frame 1", or with the next free number, and take in every object, group and smaller frame whose middle is
in it and that is in the same frame as the new one, or like it in none. Which tool is active then, and whether the frame is selected, is in
"Back to Select after use" and "Tool selection lock" in `tool-selection`. A drag shorter
than 3 screen pixels SHALL add nothing.

#### Scenario: A frame around two rectangles
- **WHEN** the tool selection lock is off, the board has two rectangles beside each other and one far away, and the user presses F and drags around the two
- **THEN** a frame named "Frame 1" is there and selected with the Select tool, and it holds the two rectangles

#### Scenario: The next name
- **WHEN** the board has a frame named "Frame 1" and the user draws another
- **THEN** it is named "Frame 2"

#### Scenario: Draw a frame around a frame
- **WHEN** a frame holds a note, the user draws a larger frame around it and moves the larger one
- **THEN** the smaller frame and the note move along
