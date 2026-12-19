# Spec Delta

## ADDED Requirements

### Requirement: Image details
When exactly one image is selected, the inspector SHALL show, instead of the hint, the image's
ID, its size in pixels, its format and its size in bytes, and fields for its name and
description (see `images`). Keys typed into these fields SHALL go into the text, as in the
inspector's other text box.

#### Scenario: An image selected
- **WHEN** the user selects an image of a screenshot 1920 by 1080 pixels stored as PNG
- **THEN** the inspector shows its ID, "1920 × 1080", "PNG", its size in KB, and empty name and description fields

#### Scenario: Typing a name
- **WHEN** an image is selected and the user types "Delete me" into its name field
- **THEN** the name is "Delete me" and the image is still on the board
