## ADDED Requirements

### Requirement: Select connected in the inspector
When Select connected would add something to the selection, the inspector SHALL show a button for it, as
the More menu does (see `quick-bar`). See `selection` for what it adds.

#### Scenario: Select connected in the inspector
- **WHEN** an arrow goes from one rectangle to another, and the user selects the first and presses Select connected in the inspector
- **THEN** both rectangles and the arrow are selected, and the inspector no longer has the button

#### Scenario: Connected while selected
- **WHEN** a rectangle nothing is connected to is selected, and another person in the room draws an arrow from it to another rectangle
- **THEN** the inspector shows Select connected
