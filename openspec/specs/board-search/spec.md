# board-search Specification

## Purpose

Finding a word on the board and going from one place that has it to the next, on a board too large to look through by eye.

## Requirements

### Requirement: Open the search
Ctrl+F (Command on macOS) and "Find on the board" in the menu SHALL open the search panel, with an empty field and the cursor in it, in place of the browser's own search. When it is
open already, Ctrl+F SHALL put the cursor back into its field with the text there selected. A press on the board SHALL leave the panel open and give the keys back to
the board. Where the panel is stands in `page-layout`.

#### Scenario: Open it with the key
- **WHEN** the user presses Ctrl+F and types "api"
- **THEN** the search panel is open with "api" in its field and says how many hits there are

#### Scenario: Again with the key
- **WHEN** the search is open with "api", and the user clicks on the board, presses Ctrl+F and types "lunch"
- **THEN** the panel stays open after the click, and the field has "lunch" only

#### Scenario: Open it from the menu
- **WHEN** the user opens the menu and chooses Find on the board, which shows Ctrl+F
- **THEN** the search panel is open with the cursor in its field

### Requirement: What is open when the search opens
What is being written, cropped or edited, a source editor or mind map editor included, SHALL end as by a click beside it before the search opens, and what was typed SHALL be kept. When
that asks which of two texts to keep, the search SHALL open after the answer.

#### Scenario: Open it while writing
- **WHEN** the user has typed "Plan f" into a new note and presses Ctrl+F
- **THEN** the note says "Plan f" and is closed, and the search is open

#### Scenario: Open it from an editor of a diagram
- **WHEN** a source editor with new text, or a mind map editor with a name being typed, is open and the user presses Ctrl+F
- **THEN** the editor closes, the diagram has what was typed, and the search finds it

#### Scenario: Open it after the question which text to keep
- **WHEN** Anna writes in a note that Stefan changed meanwhile and presses Ctrl+F
- **THEN** she is asked which text to keep, and the search opens after her answer

### Requirement: Where the search does not open
In Zen Mode, on the viewing page and during a drag Ctrl+F SHALL do nothing, and switching Zen Mode on SHALL close the search. In a dialog Ctrl+F SHALL be the browser's own.

#### Scenario: Where it does not open
- **WHEN** the search is open and the user switches Zen Mode on, presses Ctrl+F and leaves Zen Mode, and then presses Ctrl+F with the keyboard shortcuts open
- **THEN** the search panel is gone in Zen Mode, not back after it, and does not open over the dialog

### Requirement: Close the search
Escape and the close button SHALL close the search with the present hit selected and Select active; a hit in a group SHALL be selected alone, as inside the group. Without a hit the
selection and the tool SHALL stay. The place of the search among what Escape ends is in `giving-up`.

#### Scenario: Close it with Escape
- **WHEN** the pen is active, the present hit is a note in a group and the user presses Escape three times
- **THEN** the first press closes the search with only the note selected and Select active, the second selects the group, and the third selects nothing

#### Scenario: Close it without a hit
- **WHEN** the pen is active, nothing is found and the user presses Escape
- **THEN** the search closes with the pen still active

### Requirement: What is searched
The search SHALL look in the text of notes, texts and shapes, each of the three texts of a connector, names of frames, Mermaid sources, and names and descriptions of images, with every letter
typed. Locked objects and those in groups SHALL be found too. There SHALL be one hit for each object and text, however often the words occur in it.

#### Scenario: Every text is searched
- **WHEN** a locked note, a text in a group, a shape, all three texts of an arrow, a frame's name and a diagram's source have "api", the note twice, and the user searches for "api"
- **THEN** there are eight hits

#### Scenario: Search as one types
- **WHEN** the board has "release", "Relais" and "Réleases", and the user types "rel" and then "ease"
- **THEN** there are three hits after "rel" and two after "release", and none and no number once the field is empty

### Requirement: What counts as the same
Upper and lower case, accents, and how many spaces or line ends are between two words SHALL make no difference. Text formatted with Markdown SHALL be searched as it reads,
without its signs.

#### Scenario: Upper case, accents and Markdown
- **WHEN** a note formatted with Markdown says "The **release** notes" and the user searches for "RELEASE NOTES"
- **THEN** the note is found

### Requirement: Step through the hits
The panel SHALL say which hit is the present one and how many there are, as "3 of 12". Enter and a button SHALL go to the next hit, Shift+Enter and a button to the one before, and both SHALL go round at the
end. The hits SHALL NOT be selected.

#### Scenario: Step through the hits
- **WHEN** there are three hits and the user presses Enter three times and then Shift+Enter
- **THEN** the panel says 2, 3, 1 and 3 of 3, and nothing is selected

### Requirement: The order of the hits
The hits SHALL come in reading order, line by line from the top left to the bottom right, and frame by frame: a frame's name, then all that is in the frame, then what comes after it.

#### Scenario: Frame by frame
- **WHEN** two frames stand side by side, the left one with a note at its top and one at its bottom, and the right one with "api" in its name and in a note
- **THEN** both notes of the left frame come before the right frame's name, and its note comes last

### Requirement: Which hit is the present one
While the user types, the present hit SHALL stay the present one as long as it is found; otherwise the first one fully in sight SHALL be, or else the first. When the board changes, through others in the room too, the hits SHALL
follow, the present one SHALL stay the present one while it is there, and the view SHALL stay.

#### Scenario: The board changes
- **WHEN** the second of three hits is the present one and the user deletes the first, then the present one, and then undoes that
- **THEN** the present one stays and is "1 of 2", then the third one is the present one without the view moving, and it stays that as "2 of 2"

#### Scenario: Others change the board
- **WHEN** Anna has one hit and Stefan writes a note with the same word above it
- **THEN** Anna's panel says "2 of 2", with the same present hit

### Requirement: The view goes to a hit
Going to a hit SHALL move the view only when the hit is not fully in sight or lies below a control, and SHALL zoom in only when its text could not be read otherwise, to 100% at most. It SHALL NOT zoom out. Of an object
too large for the window its text SHALL be in sight. Going to a hit SHALL end following a person (see `presence`).

#### Scenario: A hit in sight
- **WHEN** the next hit is fully in sight at 100% and the user presses Enter
- **THEN** the view does not move

#### Scenario: A hit out of sight
- **WHEN** the next hit is far outside the window at 100% and the user presses Enter
- **THEN** it is in the middle of the window, at 100%

#### Scenario: A hit below the panel
- **WHEN** a text lies where the search panel opens and the user searches for it
- **THEN** the view moves until nothing covers the text

#### Scenario: A text too small to read
- **WHEN** the whole of a large board shows, and the user searches for a text whose letters are a few pixels high
- **THEN** the view zooms in until it can be read, and for a text with tiny letters to 100% and no further

#### Scenario: Going to a hit ends following
- **WHEN** Anna follows Stefan and goes to the next hit
- **THEN** she follows him no more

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
