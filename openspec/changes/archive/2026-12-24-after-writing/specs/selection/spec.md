## ADDED Requirements

### Requirement: What is selected after writing
After Escape ends writing, naming, cropping or the editor of a mind map or diagram, the object it was about SHALL be the only one
selected, whatever its kind and however it was opened, if it is still on the board. A press on the board that ends one of them SHALL do what it does at any
other time: on the empty board nothing SHALL be selected afterwards, and on another object that one. For a text or note tool that the
user keeps, see "Keep the tool" in `tool-selection`.

#### Scenario: Escape, then Delete
- **WHEN** the user opens a note, text, shape, connector or frame's name with a double-click or Enter, presses Escape and then Delete
- **THEN** the object was selected after Escape and is gone from the board

#### Scenario: Escape after a mind map or cropping
- **WHEN** the user edits a mind map or crops an image, presses Escape and then Delete
- **THEN** the map or the image is gone from the board

#### Scenario: A press on the empty board
- **WHEN** the user opens a note, text, shape, connector or frame's name and presses on the empty board
- **THEN** writing ends and nothing is selected

#### Scenario: A press on another object
- **WHEN** the user opens a note, text, shape, connector or frame's name and clicks a rectangle beside it
- **THEN** writing ends and only the rectangle is selected

#### Scenario: An emptied text
- **WHEN** the user opens a text with Select, deletes all of it and presses Escape
- **THEN** the text is gone and nothing is selected

### Requirement: Enter acts once
An Enter that the board takes SHALL act once, however long the key is held: it SHALL NOT act in what it opened, nor open again what
it ended. On a focused button Enter SHALL press the button and open nothing.

#### Scenario: Hold Enter
- **WHEN** a note with the text "API" is selected and the user keeps Enter down
- **THEN** the note is open for writing, and its text is still "API"

#### Scenario: Hold Enter on an image
- **WHEN** an image is selected and the user keeps Enter down, releases it and presses it again
- **THEN** cropping opened and stayed open while the key was held, and the second press ended it

## MODIFIED Requirements

### Requirement: Enter to write
With the Select tool, Enter while exactly one object is selected SHALL open what a double-click on it opens: a note, text or
shape, the text on a connector's line, a frame's name if the board draws it, a Mermaid diagram's source editor, a mind
map's editor with the root selected, or the cropping of an image. The tool SHALL stay Select. With a locked object, a
stroke or several objects selected, Enter SHALL do nothing.

#### Scenario: Enter on a note
- **WHEN** a note with the text "API" is selected with the Select tool, the user presses Enter and types "s"
- **THEN** the note's text is "APIs", and after Escape the Select tool is still active

#### Scenario: Enter on a text
- **WHEN** a text is selected with the Select tool and the user presses Enter
- **THEN** the text is open for writing

#### Scenario: Enter on two notes
- **WHEN** two notes are selected and the user presses Enter
- **THEN** neither opens for writing

#### Scenario: Enter on an arrow
- **WHEN** an arrow is selected with the Select tool, the user presses Enter and types "reads"
- **THEN** "reads" is the text on the arrow's line

#### Scenario: Enter on a diagram
- **WHEN** a flowchart is selected and the user presses Enter
- **THEN** its source editor opens with the source unchanged

#### Scenario: Enter on a mind map
- **WHEN** a mind map is selected and the user presses Enter
- **THEN** the mind map editor opens on the board with the root selected, and the map has no new node

#### Scenario: Enter on an image
- **WHEN** an image is selected and the user presses Enter
- **THEN** cropping is open

#### Scenario: Enter on a locked object
- **WHEN** a locked image or a locked diagram is selected and the user presses Enter
- **THEN** nothing opens
