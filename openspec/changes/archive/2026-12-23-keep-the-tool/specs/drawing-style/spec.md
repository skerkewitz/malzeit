## MODIFIED Requirements

### Requirement: Style applies to new objects
The selected colour and width SHALL apply to every object drawn after they were chosen, with
every tool but the note tool, and the selected fill and outline style to every shape drawn after
they were chosen. They SHALL NOT change objects already on the board, except selected ones (see
"Style applies to the selection"), and SHALL stay selected when the user switches tools, also
through the note tool and back.

#### Scenario: Change colour after drawing
- **WHEN** Keep the tool is on (`tool-selection`), the user draws a rectangle in black and then picks blue
- **THEN** the rectangle stays black, and the next object is blue

#### Scenario: Switch tools
- **WHEN** the user picks green with the pen and then switches to the shape tool with the ellipse
- **THEN** green is still selected and the ellipse is drawn in green

#### Scenario: Fill stays for the next shape
- **WHEN** the user picks light green, draws a diamond, presses `P`, then `O`, and draws an ellipse
- **THEN** both shapes are filled light green
