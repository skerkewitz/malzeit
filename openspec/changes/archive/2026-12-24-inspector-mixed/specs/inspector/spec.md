## MODIFIED Requirements

### Requirement: What the inspector shows
When exactly one Mermaid diagram is selected, the inspector SHALL show its source in a text
box, the error line, and a button that opens the source editor. When the selection holds at
least one pen stroke, it SHALL show a "Tidy up" button (see `shape-recognition`), whatever else is selected. With nothing
selected it SHALL show the style for new objects (see "Style in the inspector") and, in a room,
the room (see "The room link in the inspector"); otherwise a short hint of what it shows.

#### Scenario: A diagram selected
- **WHEN** the user selects a Mermaid diagram
- **THEN** the inspector shows its source and an "Open editor" button

#### Scenario: A rectangle selected
- **WHEN** the user selects a rectangle
- **THEN** the inspector shows the rectangle's colour and width and no text box

#### Scenario: Strokes selected
- **WHEN** the user selects two pen strokes and a note
- **THEN** the inspector shows the "Tidy up" button

#### Scenario: Strokes and a diagram selected
- **WHEN** the user selects a pen stroke that looks like a box and a Mermaid diagram, and clicks Tidy up
- **THEN** the stroke becomes a rectangle, and the diagram and its looks in the inspector stay

#### Scenario: Nothing selected
- **WHEN** the user is not in a room, the Select tool is active and nothing is selected
- **THEN** the inspector shows a short hint, and no board name

## ADDED Requirements

### Requirement: Settings of a mixed selection
The inspector SHALL show a style setting when at least one selected object has it, whatever else is selected. A pick
SHALL change the objects that have the setting and leave the others as they are. Where those that have it differ,
the setting SHALL show that they do, with no value looking selected. "Colours of notes among other objects" has
the one exception.

#### Scenario: A note and a shape together
- **WHEN** a note in Sans with Markdown on and a rectangle with text in Serif with Markdown off are selected
- **THEN** the inspector shows the fonts and Markdown and Plain with none pressed, and the rectangle's kind, corners, fill, outline style and text settings, but no line colour, width or note colours; picking Mono sets both, and picking light blue as the fill only the rectangle

### Requirement: Colours of notes among other objects
With notes selected together with strokes, connectors, shapes or texts, the inspector SHALL leave out the line colour,
the width and the note colours, as the quick bar does. Beside diagrams, images and frames the note colours SHALL show.

#### Scenario: A note and an image together
- **WHEN** a note and an image are selected and the user picks Pink in the inspector
- **THEN** the note is pink and the image is unchanged, and the quick bar shows no colours

### Requirement: The colour of the other texts
Beside the text colour of shapes, Text SHALL say that the other selected texts and those of connectors have the colour
of the outline or the line. While the line colour is left out because of a note, it SHALL NOT say so.

#### Scenario: A loose text beside a shape with text
- **WHEN** a rectangle with text and a text are selected and the user picks white as the text colour
- **THEN** the text in the rectangle is white and the other text is unchanged, and the inspector says that other texts are as the outline
