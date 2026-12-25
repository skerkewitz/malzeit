## ADDED Requirements

### Requirement: Colour and width without an outline
While all selected shapes have no outline, or new shapes would have none, the inspector SHALL show neither the colour nor
the width of the outline, only its style. When one of them has an outline, or another selected object takes them, both SHALL
show and say what the objects with a line share.

#### Scenario: The rows go and come back
- **WHEN** a filled rectangle is selected and the user picks None, and then Dashed
- **THEN** Outline has only the style after the first pick, and the colour and the width again after the second

#### Scenario: One of several has an outline
- **WHEN** a filled shape without an outline and a red one with an outline 6 wide are selected
- **THEN** the inspector shows red and the width 6
