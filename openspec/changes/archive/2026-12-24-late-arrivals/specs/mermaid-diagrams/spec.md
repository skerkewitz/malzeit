## ADDED Requirements

### Requirement: A new diagram that is ready late
When the user went on before a new diagram was ready, it SHALL be added as "What is ready late" in `clipboard` says,
and no editor SHALL open for it.

#### Scenario: Write while a new diagram is on its way
- **WHEN** the user presses `M`, opens a new note at once and types while the diagram arrives
- **THEN** the note has everything that was typed, the diagram has its starter source, and no source editor opens

#### Scenario: Draw while a new diagram is on its way
- **WHEN** the user presses `M` and is drawing a stroke when the diagram is ready
- **THEN** the diagram is added when the stroke ends, the pen stays active, and no source editor opens
