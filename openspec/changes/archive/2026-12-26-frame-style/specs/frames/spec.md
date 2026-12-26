# frames Delta

## ADDED Requirements

### Requirement: The fill of a frame
The fill of a frame SHALL be a colour, a gradient or None, white until it is changed. With None, or where a colour is see-through, what lies
behind the frame SHALL show, the board's grid too, which nothing in the frame SHALL snap to. Its grids SHALL be drawn over the fill. The name above it SHALL keep its colour. Another fill or outline
SHALL change nothing of what the frame holds.

#### Scenario: A dark frame
- **WHEN** a frame that holds a red rectangle is selected and the user gives it a black fill
- **THEN** the frame is black, the rectangle is as it was, and both move together

#### Scenario: A frame without a fill in a frame
- **WHEN** a frame lies in a light blue one and the user picks None as its fill
- **THEN** light blue shows in it, and its edge is still seen

### Requirement: The outline of a frame
A frame SHALL have a thin grey edge, one screen pixel wide at every zoom, until the colour, the width or the line style of its outline is changed. From then on it SHALL have an
outline as a shape has, which grows with the zoom, at first 1 wide and grey where nothing else was picked. Thin SHALL bring the thin edge
back. None SHALL count as the outline only while the frame has a fill; without one the frame SHALL be drawn with its line.

#### Scenario: The thin edge when zoomed in
- **WHEN** a new frame is on the board and the user zooms in to 400%
- **THEN** its edge is still one screen pixel wide

#### Scenario: A chosen outline grows with the zoom
- **WHEN** the user makes the outline of a frame 6 wide and zooms in to 400%
- **THEN** the outline is 24 screen pixels wide

#### Scenario: Two people take away both
- **WHEN** Anna and Stefan are in a room with a frame, and at once Anna picks None as its fill and Stefan None as its outline
- **THEN** both see the frame with its edge

### Requirement: Clicks in a frame with a fill
What a press does in a frame, and what lies behind it for a click, a box and a lasso, SHALL be the same with every fill and with None. A
press on a thick outline SHALL pick the frame.

#### Scenario: Drag in a dark frame
- **WHEN** a frame with a black fill holds two notes and the user drags a box around them that starts on an empty place in the frame
- **THEN** the two notes are selected and the frame is not

#### Scenario: Press on a thick outline
- **WHEN** a frame has an outline 24 wide and the user clicks 10 units outside its side
- **THEN** the frame is selected

## MODIFIED Requirements

### Requirement: How a frame looks
A frame SHALL be an area, white with a thin grey edge until it is given another fill or outline, with its name above its top left corner, as large
on the screen at every zoom and cut to the frame's width. The board SHALL NOT draw the title of an inner
frame, one that is in another frame; the frame keeps its name. What sticks out of a frame SHALL stay
visible.

#### Scenario: Below what is drawn
- **WHEN** a red filled rectangle is on the board and the user draws a frame around it
- **THEN** the rectangle is still seen in red

#### Scenario: The title when zoomed out
- **WHEN** the user zooms out to 25%
- **THEN** the frame's title is as high on the screen as at 100%

#### Scenario: The title of an inner frame
- **WHEN** the user drags the frame "Till" into the frame "Shop", and then out of it
- **THEN** the title of Till is not drawn while it is in Shop, and is drawn again afterwards
