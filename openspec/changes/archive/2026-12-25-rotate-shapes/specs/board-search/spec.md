## MODIFIED Requirements

### Requirement: Marks on the hits
While the search is open, every hit SHALL have a thin line around it, a connector around the text that was found and an object at an angle at that angle, and the present one a stronger line. In the present hit the words that were
found SHALL be marked where the board shows them as text; those of diagrams and images SHALL NOT be. The marks SHALL NOT be saved, exported or seen by others.

#### Scenario: Marks on the board
- **WHEN** the user searches for "api" on a board with three such notes, and then closes the search
- **THEN** each has a line around it, the first a stronger one, the saved file has the same objects as before, and the lines are gone at the end

#### Scenario: The words in the present hit
- **WHEN** the present hit is a note that says "The API" and the user searches for "api"
- **THEN** "API" is marked in the note

#### Scenario: A label that runs upwards
- **WHEN** the present hit is a text at 270° that says "Accounts payable" and the user searches for "payable"
- **THEN** "payable" is marked where it stands on the board, and the line goes round the text at its angle

#### Scenario: Seen by nobody else
- **WHEN** Anna searches in a room with Stefan
- **THEN** Stefan's board has no search and no marks
