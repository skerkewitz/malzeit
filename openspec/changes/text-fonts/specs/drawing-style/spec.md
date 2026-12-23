## ADDED Requirements

### Requirement: Fonts
Notes, shapes, connectors and texts SHALL be set in one of four fonts malzeit brings along: Sans, Serif, Mono or
Handwritten. A new object SHALL have Sans, or the font picked last, however it is made. Picking a font SHALL set
the selected objects in it, as one change. A sign a font does not have SHALL come from Sans, and from the system
when that has none either. An object without a font SHALL stay in the system's. Diagrams and the names of frames
SHALL have no font.

#### Scenario: New text in Sans
- **WHEN** the user makes a text, a note, a shape and an arrow in a browser that has just opened malzeit
- **THEN** all four have the font Sans

#### Scenario: Pick a font
- **WHEN** the user picks Handwritten for a text and then writes another text
- **THEN** both are in the handwritten font, and one undo after the pick gives the first its font back

#### Scenario: A board from before the fonts
- **WHEN** the user opens a file whose text has no font
- **THEN** the text shows in the system's font, as wide as before

### Requirement: A font is shown before it is picked
While the pointer is on a font in the control, the selected objects SHALL show in it, and SHALL show in their own
again when it leaves. This SHALL be seen in this browser only, SHALL NOT be a change of the board, and the control
SHALL go on telling the font the objects have.

#### Scenario: Point at a font
- **WHEN** a text in Sans is selected and the user moves the pointer onto Mono and away again
- **THEN** the text shows in Mono and then in Sans, and there is no step to undo for it

#### Scenario: Point at a font in a room
- **WHEN** Anna points at Mono for a text and then picks it
- **THEN** Ben sees the text in Mono only once Anna has picked it

### Requirement: Fonts come before the layout
The page SHALL load the fonts from its own server before it lays out the board. When they take more than three
seconds, the board SHALL show without them, and be measured again once they are there. Until then a shape that
grows with its text SHALL keep its height, and afterwards SHALL be as tall as the text needs.

#### Scenario: Fonts that come late
- **WHEN** the fonts take longer than three seconds and a text in Mono is on the board
- **THEN** the board shows, and the text's frame has the width of the text in Mono once the fonts are there

#### Scenario: A growing shape waits for the fonts
- **WHEN** the user picks Mono for a growing shape while the fonts are not there
- **THEN** its height stays, and is that of the text in Mono once they are there
