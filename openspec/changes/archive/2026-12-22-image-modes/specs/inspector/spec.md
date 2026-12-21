## MODIFIED Requirements

### Requirement: Image details
When exactly one image is selected, the inspector SHALL show, instead of the hint, the image's
mode as a choice of Fill, Fit and Crop (see `images`), its ID, its size in pixels, its format and
its size in bytes, and fields for its name and description.

#### Scenario: An image selected
- **WHEN** the user selects an image of a screenshot 1920 by 1080 pixels stored as PNG
- **THEN** the inspector shows Fill chosen as its mode, its ID, "1920 × 1080", "PNG", its size in KB, and empty name and description fields

#### Scenario: Typing a name
- **WHEN** an image is selected and the user types "Delete me" into its name field
- **THEN** the name is "Delete me" and the image is still on the board
