## MODIFIED Requirements

### Requirement: Image details
When exactly one image is selected, the inspector SHALL show, instead of the hint, the image's
ID, its size in pixels, its format and its size in bytes, and fields for its name and
description (see `images`).

#### Scenario: An image selected
- **WHEN** the user selects an image of a screenshot 1920 by 1080 pixels stored as PNG
- **THEN** the inspector shows its ID, "1920 × 1080", "PNG", its size in KB, and empty name and description fields

#### Scenario: Typing a name
- **WHEN** an image is selected and the user types "Delete me" into its name field
- **THEN** the name is "Delete me" and the image is still on the board

## REMOVED Requirements

### Requirement: Keys in the inspector
**Reason**: The keys rule is one requirement for every text field now.
**Migration**: "Keys go into a focused text field" in `page-layout` covers the inspector's text box and image fields and holds the scenario as "Typing letters and Delete in the inspector".
