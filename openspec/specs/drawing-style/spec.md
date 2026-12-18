# drawing-style Specification

## Purpose

The colour and width new objects are drawn with: a small fixed set to choose from, so that
sketches stay readable and choosing is quick.

## Requirements

### Requirement: Six colours
The toolbar SHALL offer six colours: black `#1e1e1e`, red `#e03131`, blue `#1971c2`, green
`#2f9e44`, orange `#f08c00` and grey `#868e96`, while any tool but the note tool is active
(see `sticky-notes` for the note colours). The selected colour SHALL look selected. Black
SHALL be selected when the page loads.

#### Scenario: Pick a colour
- **WHEN** the user clicks the red colour
- **THEN** red is the selected colour, and the next object is drawn in red

### Requirement: Three widths
The toolbar SHALL offer three widths: thin (1.5 canvas units), medium (3) and thick (6). The
selected width SHALL look selected. Medium SHALL be selected when the page loads.

#### Scenario: Pick a width
- **WHEN** the user clicks thick and draws a line
- **THEN** the line is 6 canvas units wide

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool. They SHALL NOT change objects already on the board, and SHALL
stay selected when the user switches tools, also through the note tool and back.

#### Scenario: Change colour after drawing
- **WHEN** the user draws a rectangle in black and then picks blue
- **THEN** the rectangle stays black, and the next object is blue

#### Scenario: Switch tools
- **WHEN** the user picks green with the pen and then switches to the ellipse tool
- **THEN** green is still selected and the ellipse is drawn in green

### Requirement: Text size follows the width
Text SHALL take the selected colour, and its size SHALL follow the selected width: 16 canvas
units for thin, 24 for medium and 36 for thick.

#### Scenario: Thick text
- **WHEN** thick is selected and the user writes a text
- **THEN** the text is 36 canvas units high
