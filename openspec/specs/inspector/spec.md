# inspector Specification

## Purpose

One place to see and change the attributes of what is selected: a panel on the right edge of
the window, next to the board.

## Requirements

### Requirement: Inspector panel
The page SHALL show the inspector as a panel along the right edge of the window, open when
malzeit is first used. The board SHALL take the rest of the window, so that nothing on it is
hidden under the panel; the toolbar and the zoom display SHALL stay over the board.

#### Scenario: First visit
- **WHEN** the user opens malzeit for the first time in this browser
- **THEN** the inspector is open on the right, and a stroke drawn up to the panel's edge is fully visible

### Requirement: Collapse and expand
A button on the inspector SHALL collapse it to a narrow strip, and a button on the strip SHALL
open it again; the board SHALL grow and shrink with it, and the view SHALL keep the board's
content where it was on the screen. Whether the inspector is collapsed SHALL be kept in the
browser for the next visit.

#### Scenario: Collapse
- **WHEN** the inspector is open and the user clicks its collapse button
- **THEN** the inspector becomes a narrow strip, the board reaches almost to the right edge, and the objects stay where they were on the screen

#### Scenario: Collapsed after a reload
- **WHEN** the user collapses the inspector and reloads the page
- **THEN** the inspector is collapsed

### Requirement: What the inspector shows
When exactly one Mermaid diagram is selected, the inspector SHALL show its source in a text
box, the error line, and a button that opens the source editor. When the selection holds at
least one pen stroke, the inspector SHALL show a "Tidy up" button (see `shape-recognition`).
For any other selection, or none, it SHALL show a short hint that it shows the source of a
selected Mermaid diagram and tidies up selected pen strokes.

#### Scenario: A diagram selected
- **WHEN** the user selects a Mermaid diagram
- **THEN** the inspector shows its source and an "Open editor" button

#### Scenario: A rectangle selected
- **WHEN** the user selects a rectangle
- **THEN** the inspector shows the hint and no text box

#### Scenario: Strokes selected
- **WHEN** the user selects two pen strokes and a note
- **THEN** the inspector shows the "Tidy up" button

### Requirement: Keys in the inspector
Keys typed into the inspector's text box SHALL go into the text and SHALL NOT switch tools,
delete objects, undo board changes or move the selection.

#### Scenario: Typing letters and Delete
- **WHEN** a diagram is selected, the user clicks into the inspector's text box and types `r`, then presses Delete
- **THEN** the source changes, the tool is still Select, and the diagram is still on the board and selected
