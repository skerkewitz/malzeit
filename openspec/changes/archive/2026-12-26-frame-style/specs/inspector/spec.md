# inspector Delta

## ADDED Requirements

### Requirement: The style of a frame in the inspector
Selected frames SHALL have the rows Fill, Outline and Stroke, with the popups shapes have. While a frame has its thin edge, Outline and Stroke SHALL say Thin, and while none of them has an outline there SHALL be no row Stroke. Thin in the popup of
Outline SHALL give the selected frames their thin edge back and leave shapes as they are; Plain SHALL give a frame a solid line.

#### Scenario: A new frame in the inspector
- **WHEN** the user selects a new frame
- **THEN** the rows are Fill `#ffffff`, Outline Thin and Stroke Thin, and below them stand its name and its grids

#### Scenario: Away from the thin edge and back
- **WHEN** a new frame is selected and the user picks a width of 6, then dashed, and then Thin in the popup of Outline
- **THEN** its outline is grey and 6 wide, then dashed, and then the thin edge

### Requirement: When a frame can have None
For frames, None in the popup of Fill SHALL be greyed out while none of them has an outline, and None in the popup of Outline while none of
them has a fill. The tooltip SHALL say why.

#### Scenario: None for one and then for the other
- **WHEN** a frame is selected and the user picks None as its outline, looks at Fill, picks Thin again and None as its fill, and looks at Outline
- **THEN** None is greyed out in Fill the first time and in Outline the second time

## MODIFIED Requirements

### Requirement: The kinds in the colour popup
The popup of Fill SHALL have None, Plain, Linear and Radial at its top, that of an outline None and Plain, and for frames Thin between them. Text of shapes SHALL have As the outline and Own colour. The colours of lines, of
other texts and of notes SHALL have no kinds. Without a colour, the wheel, the sliders and the hex field SHALL NOT show, and a click on a colour SHALL choose Plain or Own
colour with it. Where the objects differ, no kind SHALL look selected.

#### Scenario: From None to a colour
- **WHEN** a rectangle without a fill is selected, and the user opens Fill and clicks light green
- **THEN** the popup had None chosen and no wheel, and then has Plain chosen, light green selected and the wheel

#### Scenario: No kinds for an arrow
- **WHEN** an arrow is selected and the user opens Line
- **THEN** the popup starts with the colours

### Requirement: What stands below the rows
Actions on the selection, which are Align, Select connected and Tidy up, SHALL stand below the rows as buttons. So SHALL the fields of an image, a frame and a diagram and the colours of a mind map, each under a
heading. They SHALL work in the panel itself and open no popup, but for the colours of a mind map.

#### Scenario: Align without a popup
- **WHEN** two rectangles are selected
- **THEN** the buttons of Align are in the panel below the rows, and one click aligns the rectangles

#### Scenario: A frame alone
- **WHEN** one frame is selected
- **THEN** the inspector shows its position and size, the rows of its fill and its outline, and below them its name and grids

### Requirement: The order of the rows
The rows SHALL keep one order for every selection and tool. First come the colours: Fill, Outline or Line, Text and Paper. Then come Shape, Corners, Arc, Stroke,
Shadow, Shadow colour, Route, Start, End, Font, Layout and Format. The row for the line colour SHALL be called Outline for shapes and frames alone, and Line when a
connector or a pen stroke is selected as well.

#### Scenario: The rows of an arrow
- **WHEN** the user selects an arrow
- **THEN** the rows are Line, Stroke, Route, Start, End, Font and Format, in this order

#### Scenario: The rows of a note
- **WHEN** the user selects a note
- **THEN** the rows are Paper, Font and Format, in this order

#### Scenario: The rows of a text
- **WHEN** the user selects a text
- **THEN** the rows are Text, Font, Layout and Format, in this order

#### Scenario: The rows of a tool
- **WHEN** nothing is selected and the shape tool is active after the page loads
- **THEN** the rows are Fill, Outline, Shape, Stroke, Shadow, Font and Format, for new shapes
