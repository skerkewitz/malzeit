## MODIFIED Requirements

### Requirement: Pin a panel to its objects
The quick bar and each popover SHALL have a pin button at its right end that shows whether the
panel is pinned. A pinned panel SHALL stay open where it is and stay tied to the objects it was
opened for: it SHALL show and change those objects whatever is selected afterwards. A style picked in
a pinned bar SHALL become the style for new objects as one from an unpinned bar does. Selecting
other objects SHALL give them their own quick bar beside the pinned one.

#### Scenario: Pinned details stay with the image
- **WHEN** the user pins the Details popover of an image and then selects a rectangle
- **THEN** the popover still shows the image's details and stays where it was, and the rectangle has its own quick bar

#### Scenario: Change through a pinned bar
- **WHEN** the user pins the quick bar of a rectangle, selects an ellipse, and picks red in the pinned bar
- **THEN** the rectangle turns red, the ellipse keeps its colour, and the next object drawn is red
