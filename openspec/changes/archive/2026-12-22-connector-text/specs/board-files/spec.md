## ADDED Requirements

### Requirement: Connector texts in a file
A file SHALL hold for each connector its texts, where the one on the line lies, their size and whether
they are read as Markdown. Connectors of a file saved before format version 15 SHALL open without
texts and look as they did. The same SHALL hold on the clipboard, in what the browser keeps, and in a
room.

#### Scenario: Connector texts come back
- **WHEN** the user saves a board with an arrow with "1" at its start, a bold "reads" slid along its line and "n" at its end, all in large text, and opens the file again
- **THEN** the arrow shows the same texts at the same places in the same size
