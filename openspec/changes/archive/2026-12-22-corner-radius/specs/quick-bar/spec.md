## ADDED Requirements

### Requirement: Corners in the quick bar
When the selection holds only rectangles, the quick bar SHALL also hold the corners, a button
that shows the radius the rectangles share and opens a small menu below it, as the shape kind
does (see "Shapes in the quick bar" and "Corner radius" in `shape-tools`). It SHALL offer None,
Small (8), Large (24) and Pill (9999) for all corners, and a pick SHALL change only the selected
rectangles.

#### Scenario: A pill from the quick bar
- **WHEN** a rectangle 200 wide and 60 high is selected and the user picks Pill from the quick bar's corners
- **THEN** its ends are half circles, the corners button shows Pill, and the shape kind shows the rounded box

#### Scenario: Corners and other shapes
- **WHEN** a rectangle and a diamond are selected
- **THEN** the quick bar shows the kind and the fill, and no corners
