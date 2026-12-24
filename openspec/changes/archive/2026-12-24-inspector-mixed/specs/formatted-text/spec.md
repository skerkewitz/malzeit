## MODIFIED Requirements

### Requirement: Markdown for new objects
New objects, recognized and pasted ones included, SHALL have Markdown on when the page loads. The
switch SHALL also set what the objects made next get: notes have a setting of their own for that, and
shapes, texts and connectors share one. Picked for notes selected together with any of those, it SHALL set both.

#### Scenario: Plain notes placed next
- **WHEN** the note tool is active, the user picks Plain in the inspector and writes "**a**" in a new note
- **THEN** the note shows "**a**" as typed

#### Scenario: Plain shapes drawn next
- **WHEN** the shape tool is active, the user picks Plain in the inspector, draws a rectangle and writes "*a*" in it
- **THEN** the rectangle shows "*a*" as typed, and a new note still has Markdown on

#### Scenario: Plain for a note and a shape
- **WHEN** a note with Markdown on and a rectangle with it off are selected and the user picks Plain in the inspector
- **THEN** both show their text as typed, and Plain is pressed for the note tool and for the shape tool
