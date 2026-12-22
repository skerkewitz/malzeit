## MODIFIED Requirements

### Requirement: Six colours
The inspector, the quick bar and the pen's row SHALL offer six colours: black `#1e1e1e`, red
`#e03131`, blue `#1971c2`, green `#2f9e44`, orange `#f08c00` and grey `#868e96`, where they show
line colours (see `inspector`, `quick-bar` and "A row of choices for the active tool" in
`tool-selection`), the quick bar in a menu; notes have their own colours (see `sticky-notes`).
The selected colour SHALL look selected in each. Black SHALL be selected when the page loads.

#### Scenario: Pick a colour
- **WHEN** the pen is active and the user clicks the red colour in the inspector
- **THEN** red is the selected colour, and the next object is drawn in red

#### Scenario: Only notes selected
- **WHEN** the Select tool is active and two notes are selected
- **THEN** the inspector and the quick bar show the note colours

#### Scenario: A colour from the pen's row
- **WHEN** the pen is active and the user clicks blue in its row
- **THEN** blue looks selected in the row and in the inspector, and the next stroke is blue
