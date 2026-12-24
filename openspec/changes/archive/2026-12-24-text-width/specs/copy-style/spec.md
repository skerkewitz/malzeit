## ADDED Requirements

### Requirement: The width of a text in a style
The style of a text that has a width SHALL hold it. Only texts that have a width themselves SHALL take it, and the
style of a text without one SHALL leave the width of others as it is.

#### Scenario: The width of a text goes along
- **WHEN** the user copies the style of a text 200 wide and pastes it onto a text 300 wide and a text without a width
- **THEN** the first is 200 wide, and the second still has no width
