## MODIFIED Requirements

### Requirement: Select connected in the More menu
Before the other arranging items, More SHALL hold Select connected, without a key, when it would add
something to the bar's objects. From a pinned bar it SHALL select the bar's objects and what is connected to them, in
place of the selection. See `selection` for what it adds.

#### Scenario: Select connected from the menu
- **WHEN** an arrow goes from one rectangle to another, and the user selects the first and chooses Select connected in More
- **THEN** both rectangles and the arrow are selected, and More no longer has Select connected

#### Scenario: Nothing connected
- **WHEN** the user opens More for a rectangle that no arrow sticks to
- **THEN** the menu has no Select connected

#### Scenario: Select connected from a pinned bar
- **WHEN** the quick bar of a rectangle with an arrow to another is pinned, an ellipse is selected, and the user chooses Select connected in the pinned bar's More
- **THEN** both rectangles and the arrow are selected, and the ellipse is not
