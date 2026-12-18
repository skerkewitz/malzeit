# Spec Delta

## MODIFIED Requirements

### Requirement: Stroke style
A stroke SHALL be drawn in the selected colour and width (see `drawing-style`), with round ends
and joins. Its width is in canvas units, so that it gets wider on screen when the view zooms
in.

#### Scenario: Zoomed in
- **WHEN** a stroke was drawn at 100% and the user zooms to 200%
- **THEN** the stroke appears twice as wide on screen

#### Scenario: Coloured stroke
- **WHEN** the user picks blue and thin and draws with the pen
- **THEN** the stroke is blue and 1.5 canvas units wide
