## ADDED Requirements

### Requirement: New images keep their proportions
A new image, pasted or dropped, SHALL keep its proportions (see "Keep proportions" in
`move-and-resize`), so that it is not distorted by a resize. Fill, Fit and Crop SHALL work as
before on a box whose proportions differ from its picture's; to get such a box, the user switches
Keep proportions off first. In Crop, a resize of the box SHALL keep the box's proportions while
the setting is on, and the picture SHALL stay where it is.

#### Scenario: A pasted screenshot keeps its proportions
- **WHEN** the user pastes a screenshot that makes an image 400 by 300 and drags its bottom right handle 200 pixels left and 200 pixels up, without Shift
- **THEN** the image is 200 wide and 150 high and shows the whole screenshot

#### Scenario: A flat box for a screenshot
- **WHEN** the user pastes a screenshot that makes an image 400 by 300, switches Keep proportions off and drags its bottom right handle 250 pixels up
- **THEN** the image is 400 wide and 50 high, and shows the middle of the screenshot, as Fill does

#### Scenario: Crop keeps the window's proportions
- **WHEN** a new image 400 by 300 in Crop is selected and the user drags its bottom right handle 200 pixels left and 150 pixels up
- **THEN** the box is 200 by 150, and the picture stays where it was on the board
