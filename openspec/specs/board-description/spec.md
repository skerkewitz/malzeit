# board-description Specification

## Purpose

What a board is about: its description and its tags, the dialog that holds both, and that saving asks for the description, so that the right
one of many saved boards can be found.

## Requirements

### Requirement: The description and the tags of a board
A board SHALL have at most one description, a text of up to 500 characters about the whole board, and up to 20 tags of up to 30
characters each. Blanks around them SHALL be dropped, and a text of blanks only SHALL count as none. Upper and lower case SHALL NOT make
another tag: one that is added again SHALL keep its first spelling. Both SHALL be kept with the board in the browser, and a new board
SHALL have neither. A change of either SHALL count as an unsaved change.

#### Scenario: Describe a board
- **WHEN** the user chooses Description and tags in the main menu, writes "How login works", adds the tags "login" and "API", and clicks Done
- **THEN** the dialog shows all three when it is opened again, and the page title has the unsaved mark

#### Scenario: The same tag in other letters
- **WHEN** the board has the tag "API" and the user adds "api"
- **THEN** the board has one tag, "API"

#### Scenario: Described before the reload
- **WHEN** the user describes the board, adds a tag and reloads the page
- **THEN** the board has the description and the tag

#### Scenario: A new board has no description
- **WHEN** the board has a description and a tag and the user starts a new board
- **THEN** the new board has neither

### Requirement: The dialog Description and tags
One dialog SHALL hold the description and the tags. Enter or a comma SHALL add the tag being typed, and a button at each tag SHALL take it
out. Nothing SHALL change on the board before the dialog is confirmed; a tag that is still being typed then SHALL count. Cancel
and Escape SHALL leave the board as it was. At 20 tags the field for tags SHALL say that there can be no more.

#### Scenario: Take a tag out
- **WHEN** the board has the tags "API" and "login", and the user takes "API" out and clicks Done
- **THEN** the board has the tag "login" only

#### Scenario: Cancel the description
- **WHEN** the user writes a description, adds a tag and clicks Cancel
- **THEN** the board has neither, and nothing can be undone

#### Scenario: Twenty tags
- **WHEN** the user adds a twentieth tag
- **THEN** the field takes no more and says that a board has at most 20 tags

### Requirement: Saving asks for the description
Saving a board without a description SHALL open the dialog first and SHALL save the file once it is confirmed. It SHALL NOT be possible
to confirm it without a description. Cancel SHALL save nothing and leave the board as it was. What was confirmed SHALL stay on the board also when the
browser then does not save the file. A board with a description SHALL be saved at once. In Zen Mode saving SHALL ask in the same way.

#### Scenario: The first save
- **WHEN** the board has a rectangle and no description, the user presses Ctrl+S, writes "How login works" and clicks Save
- **THEN** a file with the rectangle and the description is downloaded, and the page title has no unsaved mark

#### Scenario: Cancel the save
- **WHEN** the board has no description, and the user presses Ctrl+S, writes a description and clicks Cancel
- **THEN** no file is downloaded, and the board has no description and its unsaved changes

#### Scenario: Blanks are no description
- **WHEN** the dialog is open for saving and the user types three spaces as the description
- **THEN** Save cannot be clicked

#### Scenario: Save again
- **WHEN** the user has saved the board with a description, moves the rectangle and presses Ctrl+S
- **THEN** the file is downloaded without a question

#### Scenario: Save in Zen Mode
- **WHEN** the board has no description and the user presses Ctrl+S in Zen Mode, writes one and clicks Save
- **THEN** the file is downloaded with it, and Zen Mode is still on

### Requirement: The description in a room
Everybody in a room SHALL see and be able to change the description and the tags. When two people add or remove different tags at once,
both changes SHALL hold. The dialog SHALL show what others change while it is open, except for what was typed or changed in it. Joining, sharing and
leaving a room SHALL treat both as the grid: they go with the board.

#### Scenario: Everybody's description
- **WHEN** Stefan describes his board and shares it, Anna joins, and Anna adds the tag "retro"
- **THEN** Anna saw Stefan's description, and Stefan's board has the tag

#### Scenario: Two people add a tag
- **WHEN** Anna and Stefan have the dialog open, Anna adds "api" and clicks Done, and then Stefan adds "retro" and clicks Done
- **THEN** both boards have both tags

### Requirement: The description is not on the canvas
Copied objects SHALL NOT take the description and the tags along, and exported pictures SHALL NOT hold them.

#### Scenario: Copy everything and export
- **WHEN** a board with a note has a description and a tag, and the user copies all, exports it as SVG, and pastes into a new board
- **THEN** the picture has neither text, and the new board has the note and no description
