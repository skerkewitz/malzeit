## ADDED Requirements

### Requirement: The font of code
Code in an object with a font SHALL be set in malzeit's own Mono, whatever the object's font. In an object without
one it SHALL be in the system's monospaced font.

#### Scenario: Code in an object with a font
- **WHEN** a note in Serif and a note without a font hold a code piece
- **THEN** the first shows it in malzeit's Mono and the second in the system's monospaced font
