## ADDED Requirements

### Requirement: Swap heads in the inspector
Between the start heads and the end heads of the selection the inspector SHALL show a button Swap heads, with a tooltip, when
the More menu has that item (see `quick-bar`). For the connector tool with nothing selected there SHALL be no such button. See
`drawing-style` for what it does.

#### Scenario: Swap heads in the inspector
- **WHEN** an arrow is selected and the user presses Swap heads in the inspector
- **THEN** the start heads show the open arrow selected and the end heads none, and pressing it again turns them back

#### Scenario: No swap for the connector tool
- **WHEN** nothing is selected and the connector tool is active with Arrow
- **THEN** the inspector shows the start heads and the end heads, and no Swap heads
