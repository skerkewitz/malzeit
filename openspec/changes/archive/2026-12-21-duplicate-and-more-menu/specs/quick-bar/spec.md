## MODIFIED Requirements

### Requirement: What the quick bar holds
The quick bar SHALL hold the line colours and widths when the selection holds a stroke, line,
arrow, rectangle, ellipse or text and otherwise only such objects, diagrams and images; the note
colours when only notes are selected; Details when the selection is one image; Edit source when
it is one Mermaid diagram; and Delete and More always. The colour and width that the styled
objects all share SHALL look selected; diagrams and images keep their look (see `drawing-style`).

#### Scenario: Shapes and a text
- **WHEN** a red rectangle and a red text are selected
- **THEN** the quick bar shows the line colours with red selected, the widths, Delete and More

#### Scenario: A rectangle and an image
- **WHEN** a red rectangle and an image are selected
- **THEN** the quick bar shows the line colours with red selected, the widths, Delete and More

#### Scenario: A note and a rectangle
- **WHEN** a note and a rectangle are selected
- **THEN** the quick bar shows only Delete and More

#### Scenario: An image
- **WHEN** one image is selected
- **THEN** the quick bar shows Details, Delete and More

## ADDED Requirements

### Requirement: The More menu
More SHALL open a menu of actions on the bar's objects, each with its key (Command for Ctrl on
macOS): Copy (Ctrl+C), Cut (Ctrl+X) and Duplicate (Ctrl+D); Edit text (Enter) when the objects
are one shape and Edit source when they are one Mermaid diagram; Export… (Ctrl+Shift+E); and
Delete (Delete) last. An item SHALL do what its key does, to the bar's objects also on a pinned
bar, and close the menu. Escape or a click elsewhere SHALL close it without doing anything.

#### Scenario: The items and their keys
- **WHEN** one rectangle is selected and the user opens More in its quick bar
- **THEN** the menu shows Copy Ctrl+C, Cut Ctrl+X, Duplicate Ctrl+D, Edit text Enter, Export… Ctrl+Shift+E and Delete Delete, in that order

#### Scenario: Edit source in the menu
- **WHEN** one diagram is selected and the user opens More
- **THEN** the menu shows Edit source and not Edit text

#### Scenario: Copy from the menu
- **WHEN** a note is selected, the user chooses Copy in More and presses Ctrl+V
- **THEN** the board has two notes and the menu is closed

#### Scenario: Cut from the menu
- **WHEN** a note is selected and the user chooses Cut in More
- **THEN** the note is gone, and Ctrl+V brings a copy of it back

#### Scenario: Duplicate from a pinned bar
- **WHEN** the quick bar of a rectangle is pinned, an ellipse is selected, and the user chooses Duplicate in the pinned bar's More
- **THEN** the board has a copy of the rectangle and no copy of the ellipse

#### Scenario: Edit text from the menu
- **WHEN** one rectangle is selected and the user chooses Edit text in More and types "a"
- **THEN** the rectangle's text is "a"

#### Scenario: Export from the menu
- **WHEN** a rectangle is selected and the user chooses Export… in More
- **THEN** the export dialog opens for the selection

#### Scenario: Close the menu
- **WHEN** a rectangle is selected, its More menu is open and the user presses Escape
- **THEN** the menu closes, the rectangle is still selected and on the board
