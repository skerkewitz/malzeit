## MODIFIED Requirements

### Requirement: Show and reset the zoom
The zoom display between the zoom out and the zoom in button (see "The controls at the bottom
left" in `page-layout`) SHALL show the current zoom as a percentage. Clicking the percentage
SHALL set the zoom back to 100% around the centre of the canvas. The buttons SHALL zoom around
the centre of the canvas to the next of 10%, 25%, 50%, 75%, 100%, 150%, 200%, 300%, 400%, 600%
and 800%, out or in, and SHALL stop following a person as zooming with the wheel does (see
`presence`).

#### Scenario: Reset the zoom
- **WHEN** the zoom is 250% and the user clicks the zoom display
- **THEN** the zoom becomes 100% and the display shows 100%

#### Scenario: Zoom in with the button
- **WHEN** the zoom is 100% and the user clicks zoom in twice
- **THEN** the zoom is 200%, and the point at the centre of the canvas stays there

#### Scenario: Between two steps
- **WHEN** the zoom is 130% after using the wheel and the user clicks zoom out
- **THEN** the zoom is 100%

#### Scenario: At the limit
- **WHEN** the zoom is 800% and the user clicks zoom in
- **THEN** the zoom stays at 800%
