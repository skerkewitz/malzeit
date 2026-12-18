# Spec Delta

## MODIFIED Requirements

### Requirement: Six colours
The toolbar SHALL offer six colours: black `#1e1e1e`, red `#e03131`, blue `#1971c2`, green
`#2f9e44`, orange `#f08c00` and grey `#868e96`, while any tool but the note tool is active,
except when the selection holds only notes (see `sticky-notes` for the note colours). The
selected colour SHALL look selected. Black SHALL be selected when the page loads.

#### Scenario: Pick a colour
- **WHEN** the user clicks the red colour
- **THEN** red is the selected colour, and the next object is drawn in red

#### Scenario: Only notes selected
- **WHEN** the Select tool is active and two notes are selected
- **THEN** the toolbar shows the note colours

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool. They SHALL NOT change objects already on the board, except
selected ones (see "Style applies to the selection"), and SHALL stay selected when the user
switches tools, also through the note tool and back.

#### Scenario: Change colour after drawing
- **WHEN** the user draws a rectangle in black and then picks blue
- **THEN** the rectangle stays black, and the next object is blue

#### Scenario: Switch tools
- **WHEN** the user picks green with the pen and then switches to the ellipse tool
- **THEN** green is still selected and the ellipse is drawn in green

## ADDED Requirements

### Requirement: Style applies to the selection
Picking a colour or width while objects are selected SHALL change the selected objects and
become the style for new objects. A line colour SHALL change every selected object but notes,
a note colour every selected note. A width SHALL change the selected strokes, lines, arrows,
rectangles and ellipses, and set the size of selected texts as for new text.

#### Scenario: Recolour a selection
- **WHEN** a black rectangle and a black stroke are selected and the user picks red
- **THEN** both are red, and the next object drawn is red

#### Scenario: Thicker lines
- **WHEN** a thin line and a text of size 16 are selected and the user picks thick
- **THEN** the line is 6 units wide and the text is size 36
