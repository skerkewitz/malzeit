# Spec Delta

## MODIFIED Requirements

### Requirement: Six colours
The toolbar SHALL offer six colours: black `#1e1e1e`, red `#e03131`, blue `#1971c2`, green
`#2f9e44`, orange `#f08c00` and grey `#868e96`, while any tool but the note tool is active
(see `sticky-notes` for the note colours). The selected colour SHALL look selected. Black
SHALL be selected when the page loads.

#### Scenario: Pick a colour
- **WHEN** the user clicks the red colour
- **THEN** red is the selected colour, and the next object is drawn in red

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
