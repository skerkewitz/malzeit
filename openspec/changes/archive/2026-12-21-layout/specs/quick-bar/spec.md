# quick-bar Delta

## ADDED Requirements

### Requirement: Align in the quick bar
When at least two of the bar's objects or groups can be aligned (see `layout`), the bar SHALL hold
Align before Delete. It SHALL open a menu with the six ways to align, and from three objects on the
two to distribute, each with its key, and act on the bar's objects also when the bar is pinned. At the
end the menu SHALL hold the switch Keep first in place, which leaves it open.

#### Scenario: Align from the quick bar
- **WHEN** two notes at different heights are selected and the user chooses Align top in the bar's Align menu
- **THEN** their tops are level, and the menu offered no Distribute

## MODIFIED Requirements

### Requirement: What the quick bar holds
The quick bar SHALL hold the line colours and widths when the selection holds a stroke, line,
arrow, rectangle, ellipse or text and otherwise only such objects, diagrams and images; the note
colours when only notes are selected; Details when the selection is one image; Edit source when
it is one Mermaid diagram; and Delete and More always. The colour and width that the styled
objects all share SHALL look selected; diagrams and images keep their look (see `drawing-style`).

#### Scenario: Shapes and a text
- **WHEN** a red rectangle and a red text are selected
- **THEN** the quick bar shows the line colours with red selected, the widths, Align, Delete and More

#### Scenario: A rectangle and an image
- **WHEN** a red rectangle and an image are selected
- **THEN** the quick bar shows the line colours with red selected, the widths, Align, Delete and More

#### Scenario: A note and a rectangle
- **WHEN** a note and a rectangle are selected
- **THEN** the quick bar shows only Align, Delete and More

#### Scenario: An image
- **WHEN** one image is selected
- **THEN** the quick bar shows Details, Delete and More

### Requirement: Shapes in the quick bar
When the selection holds only shapes, the quick bar SHALL also hold the shape kind and the fill,
each as a button that shows the selected shapes' common value and opens the choices in a small
menu below the button, which closes after a pick (see "Choose the shape" in `shape-tools` and
"Fill colours" in `drawing-style`). A choice SHALL change the selected shapes and become the style for new shapes.

#### Scenario: Two shapes
- **WHEN** a rectangle and a diamond with a light blue fill are selected
- **THEN** the quick bar shows the kind with no kind selected, the fill light blue, the line colours, the widths, Align and Delete

#### Scenario: Fill from the quick bar
- **WHEN** a rectangle without a fill is selected and the user picks light green from the quick bar's fill
- **THEN** the rectangle is filled light green, and the next shape drawn is too

#### Scenario: A shape and a stroke
- **WHEN** a rectangle and a stroke are selected
- **THEN** the quick bar shows the line colours, the widths, Align and Delete, and no kind or fill
