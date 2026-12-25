# object-shadows Specification

## Purpose

Shapes and images that look raised above the board or sunken into it, for mockups of buttons, displays and panels, and shadows of one's own.

## Requirements

### Requirement: Shadow of a shape or an image
Shapes of every kind and images SHALL be able to have a shadow, which is None, Raised, Sunken or a custom one, and None until one is picked. A shape SHALL
throw it with its outline, and an image with its box. Raised SHALL look as if the object lay above the board, and Sunken as if it lay below it, both with the light
from above.

#### Scenario: Raise a button
- **WHEN** a filled rectangle is selected and the user picks Raised
- **THEN** a soft shadow lies around it, wider below it than above it

#### Scenario: Sink a display
- **WHEN** a filled rectangle is selected and the user picks Sunken
- **THEN** a soft shadow lies inside it along its upper edge, and hardly any at its lower edge

#### Scenario: A screenshot with a shadow
- **WHEN** an image is selected and the user picks Raised
- **THEN** a soft shadow lies around its box

### Requirement: Custom shadow
A custom shadow SHALL be a single one with an offset to the right and down, each from -200 to 200, a blur from 0 to 100, a colour with an opacity, and a side: outside, around the
object, or inside, on it. It SHALL start with the wide shadow of the look it is picked for, as large and as dark as the object shows it, and with that of Raised where there was none. For the
shape tool it SHALL start with that of a small shape.

#### Scenario: Custom from Sunken
- **WHEN** a sunken shape 100 high is selected and the user picks Custom
- **THEN** its shadow is one inside, 0 to the right, 3 down, with a blur of 4, black at 20%

#### Scenario: Custom on a large shape
- **WHEN** a raised shape 400 wide and high is selected and the user picks Custom
- **THEN** its shadow is one outside, 0 to the right, 18 down, with a blur of 21, black at 32%

#### Scenario: A coloured glow
- **WHEN** the user sets both offsets of a custom shadow to 0 and its colour to blue
- **THEN** a blue shadow lies around the shape, as wide on every side

### Requirement: The light stays above
The offset of a shadow SHALL go by the board: a shape or image that is turned SHALL keep its shadow below it.

#### Scenario: Turn a raised shape
- **WHEN** a raised shape is turned by 180°
- **THEN** its shadow is still wider below it than above it

### Requirement: See-through fills and shadows
A shadow outside SHALL NOT show through the fill or the outline of its shape or through its image, and one inside SHALL NOT show through the outline.

#### Scenario: A pane of glass
- **WHEN** a raised shape has a see-through fill
- **THEN** inside it the board shows through as without a shadow, and around it lies the shadow

#### Scenario: A see-through outline
- **WHEN** a shape with a see-through outline gets a shadow
- **THEN** the outline looks as without a shadow

### Requirement: A shadow fades with its object
The opacity of an object or of its group SHALL fade its shadow in the same measure, as one picture with the object.

#### Scenario: Fade a raised shape
- **WHEN** a shape with a black custom shadow outside gets an opacity of 50%
- **THEN** the shadow is half as dark, and does not show through the shape

### Requirement: Scale a shadow
Scaling an object SHALL multiply the offset and the blur of a custom shadow by its factor, up to their limits. Raised and Sunken SHALL stay the looks they are and go by the new size of the object.

#### Scenario: Scale a glow
- **WHEN** a shape with a custom shadow 40 down and a blur of 5 is scaled to 200%
- **THEN** its shadow is 80 down with a blur of 10

#### Scenario: Scale a raised button
- **WHEN** a raised shape 100 wide and high is scaled to 300%
- **THEN** it is still Raised, and its shadow is as wide and as dark as that of any raised shape of that size

### Requirement: Shapes without a fill have no shadow
A shape without a fill SHALL keep its shadow as a setting and not draw one. A filled shape without an outline SHALL draw it.

#### Scenario: Take the fill away
- **WHEN** the user picks No fill for a raised shape and then a fill again
- **THEN** the shadow is gone without the fill and there again with it

#### Scenario: An open arc
- **WHEN** an arc without a fill is raised
- **THEN** only its line is drawn

### Requirement: What a shadow does not count for
Clicks, the eraser, the frame of a selection, connectors and snapping SHALL go by the object without its shadow. A shadow SHALL NOT count as something a shape is
seen by, so a shape with nothing else keeps its outline.

#### Scenario: Click on the shadow
- **WHEN** the user clicks on the shadow of a shape, beside the shape
- **THEN** nothing is selected

### Requirement: Shadows while zooming
While the zoom changes, shadows MAY be shown stretched. They SHALL be sharp again at most half a second after it rests.

#### Scenario: Zoom in on a raised shape
- **WHEN** the user zooms in on a raised shape and stops
- **THEN** its shadow is as wide as the shape's size asks for, and then looks as if it had been opened at that zoom

### Requirement: Where a shadow starts
A shape SHALL throw its shadow with its fill and its outline together: one outside SHALL start at the outer edge of the outline, and one inside at its inner edge. Without an outline both SHALL
start at the edge of the fill.

#### Scenario: A thick outline
- **WHEN** two shapes with the same custom shadow outside have outlines 2 and 16 wide
- **THEN** below the outer edge of each outline the shadow is as dark and as wide

#### Scenario: A thick outline around a display
- **WHEN** a sunken shape has an outline 16 wide
- **THEN** the shadow lies on the fill along the inner edge of the outline

### Requirement: Size of Raised and Sunken
Raised and Sunken SHALL get larger and darker with the shorter side of the object. Up to 100 they SHALL be smallest and from 300 on largest, with an even change in between. The wide
shadow of a look SHALL be up to three times as large, and its thin edges less, so that they stay thin.

#### Scenario: A raised panel
- **WHEN** a shape 840 wide and high with an outline 16 wide is raised and the zoom is 34%
- **THEN** a shadow is clearly seen below it

#### Scenario: A sunken panel
- **WHEN** a shape 840 wide and high with an outline 16 wide is sunken and the zoom is 34%
- **THEN** a shadow is clearly seen inside it, along its upper edge
