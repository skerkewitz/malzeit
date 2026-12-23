## ADDED Requirements

### Requirement: Font in the inspector
With notes, shapes, connectors or texts selected, and while the tool of one is active, the inspector SHALL show the
four fonts, each name in its own font. The one the objects share, or that of new objects, SHALL be pressed, none
when they differ. For objects without a font it SHALL say that they are in the system's.

#### Scenario: Objects in different fonts
- **WHEN** a text in Serif and a note in Mono are selected, one after the other, and then two texts in different fonts together
- **THEN** the inspector shows Serif pressed, then Mono, and then none
