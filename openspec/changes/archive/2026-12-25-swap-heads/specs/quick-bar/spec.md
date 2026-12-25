## ADDED Requirements

### Requirement: Swap heads in the More menu
After the texts among the editing items, More SHALL hold Swap heads, without a key, when the bar's objects are only connectors and at least
one of them has two different heads. See `drawing-style` for what it does.

#### Scenario: Swap heads from the menu
- **WHEN** an arrow is selected and the user chooses Swap heads in More
- **THEN** the arrow has its head at its start and none at its end, and is still selected

#### Scenario: Several connectors swap their heads
- **WHEN** an arrow, a line and a connector from a filled diamond to a filled circle are selected and the user chooses Swap heads in More
- **THEN** the arrow has its head at its start, the line has none, the third goes from a filled circle to a filled diamond, and one Ctrl+Z takes all of it back

#### Scenario: Nothing to swap
- **WHEN** the user opens More for a line, for a connector with an open arrow at both ends, and for an arrow selected with a rectangle
- **THEN** the menu has no Swap heads

#### Scenario: Swap heads from a pinned bar
- **WHEN** the quick bar of an arrow is pinned, another arrow is selected, and the user chooses Swap heads in the pinned bar's More
- **THEN** only the first arrow has its head at its start
