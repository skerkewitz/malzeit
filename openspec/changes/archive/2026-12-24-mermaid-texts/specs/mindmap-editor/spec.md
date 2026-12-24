# Delta: mindmap-editor

## ADDED Requirements

### Requirement: What a renamed node keeps
A name SHALL open with the signs Mermaid draws, also those written by name or number, and with a line break as a blank.
Changing the name SHALL leave what the user did not touch as it was written in the source: line breaks, signs written by
name or number, tags and quotes. A name typed over the old one SHALL be a new one.

#### Scenario: Signs written by name
- **WHEN** a node is written `x #copy; y &mdash; z` and the user presses F2, adds "!" and presses Enter
- **THEN** the field opened with "x © y — z", the node shows "x © y — z!", and the source holds `x #copy; y &mdash; z!`

#### Scenario: A name on two lines
- **WHEN** a node is written `[one<br>two]` and the user presses F2, adds " three" and presses Enter
- **THEN** the field opened with "one two", and the source holds `[one<br>two three]`

### Requirement: A mind map without room
A change that would make the source of a mind map longer than its limit (see `mermaid-diagrams`, "A source that is too
long") SHALL NOT be made, and a message SHALL say why, also for the colours in the inspector. A name being written SHALL stay
in the field, and the map SHALL keep the last one that fits.

#### Scenario: No room for another node
- **WHEN** the source of a mind map has 49,997 characters, the user presses Tab, and then adds "1234" to the name "Food"
- **THEN** no node is added, the node is called "Food123", and a message each time names the length and the limit
