## ADDED Requirements

### Requirement: Markdown of notes in a file
A file SHALL hold for each note whether it reads its text as Markdown. A note of a file saved
before format version 13 SHALL open with Markdown off and look as it did. The same SHALL hold for
a note on the clipboard, kept in the browser, or sent to a room by an older malzeit.

#### Scenario: Markdown comes back
- **WHEN** the user saves a board with a note with Markdown on and one with it off, and opens the file again
- **THEN** the first note shows its text formatted and the second as typed

#### Scenario: An old note
- **WHEN** the user opens a file saved by malzeit 0.6.0 with a note whose text is "**API**"
- **THEN** the note shows "**API**" centred, as before, and the inspector shows Plain pressed
