## MODIFIED Requirements

### Requirement: Enter to write
With the Select tool, Enter while exactly one note, text, shape, connector or frame is selected SHALL open it, or
the frame's name if the board draws it, for writing, as a double-click on it does, of a connector the text on its line, and the tool SHALL stay Select. With anything else
selected, or several objects, Enter SHALL do nothing.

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
