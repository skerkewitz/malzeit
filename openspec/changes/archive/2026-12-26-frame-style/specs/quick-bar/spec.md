# quick-bar Delta

## ADDED Requirements

### Requirement: The fill of frames in the quick bar
When only frames are selected, the quick bar SHALL hold their fill, as for shapes, and nothing of their outline. It SHALL offer No fill only while one of them has an outline.

#### Scenario: Fill a frame from the bar
- **WHEN** a frame is selected and the user picks a colour under Fill in the quick bar
- **THEN** the frame has that fill, and the bar has neither a line colour nor a width

## MODIFIED Requirements

### Requirement: Grids in the quick bar
When the selection is one frame, the quick bar SHALL hold Fill, Grids, Delete and More.

#### Scenario: A frame
- **WHEN** one frame is selected
- **THEN** the quick bar shows Fill, Grids, Delete and More
