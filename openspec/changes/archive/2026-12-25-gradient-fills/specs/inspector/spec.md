## ADDED Requirements

### Requirement: Gradients in the inspector
While shapes are selected or the shape tool is active, the Fill section SHALL offer Plain, Linear and Radial. While one of the shapes has a
gradient, it SHALL also show the second colour, chosen as the fill is, and a button that swaps the two colours. What the shapes do not share SHALL show as
"Mixed" or with nothing selected.

#### Scenario: Settings once there is a gradient
- **WHEN** a rectangle with a plain fill is selected and the user picks Linear
- **THEN** the second colour, the swap and the angle appear, which were not there before

#### Scenario: The second colour and its swap
- **WHEN** the user picks light green as the second colour and then swaps the colours
- **THEN** the gradient starts light green and ends in the colour it had started with

### Requirement: The place of a gradient in numbers
For linear gradients of shapes on the board the Fill section SHALL show the direction in degrees from the top, clockwise, and for radial ones the
centre in percent of the width and the height and the reach in percent, where 50 goes from the middle to the edges. A typed angle SHALL turn the
gradient about its middle, and it covers as much of the shape as before. For new shapes the numbers SHALL NOT show.

#### Scenario: The centre and the reach
- **WHEN** a shape with a radial gradient is selected and the user types 25 as the centre's X and 100 as the reach
- **THEN** the gradient starts a quarter from the left and reaches as far as the shape is wide

#### Scenario: Type the direction
- **WHEN** a shape with a gradient from top to bottom is selected and the user types 90 as the angle
- **THEN** the gradient goes from the left edge to the right one

## MODIFIED Requirements

### Requirement: Collapse a section
Every section SHALL be open at first. The heading of a section with several settings SHALL be a button that collapses
and opens it with a click, Enter or Space. A section with a single setting SHALL NOT collapse. A collapsed section SHALL
hide its settings and show its main values in the heading, such as the shape's icon or the outline's colour and
width, and all of them in words in the heading's tooltip.

#### Scenario: Read a collapsed section
- **WHEN** a red rectangle with a dashed outline 6 wide is selected and Outline is collapsed
- **THEN** its heading shows red and 6, and its tooltip says red, width 6 and dashed

#### Scenario: A section of one setting
- **WHEN** the user selects a note
- **THEN** Fill has no button to collapse it, and its colours stay in sight when Text is collapsed

#### Scenario: Collapse with the keyboard
- **WHEN** a rectangle is selected, the heading of Outline has the keyboard focus and the user presses Enter
- **THEN** Outline is collapsed, and the rectangle's text does not open
