## ADDED Requirements

### Requirement: The font of what an agent adds
A note, shape, connector or text the agent adds SHALL be in Sans when it names no font. The tool SHALL take the four
fonts by name and refuse any other.

#### Scenario: An agent adds a note
- **WHEN** the agent adds a note without a font and one with the font `hand`
- **THEN** the first is in Sans and the second in the handwritten font
