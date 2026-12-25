## ADDED Requirements

### Requirement: Shadows of new shapes
New shapes SHALL take over the last shadow picked for shapes or the shape tool. One picked for images alone SHALL NOT go to new shapes, and new images SHALL have none.

#### Scenario: The next shape is raised
- **WHEN** the user picks Raised for a selected shape and draws another one
- **THEN** the other one is raised too

#### Scenario: Not from an image
- **WHEN** the user picks Raised for a selected image and draws a shape
- **THEN** the shape has no shadow
