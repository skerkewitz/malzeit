## ADDED Requirements

### Requirement: Opacity in a file
A file SHALL hold the opacity of objects and groups, and leave out 100%. A board of an older version SHALL open with
everything at 100%.

#### Scenario: Save and open a faded group
- **WHEN** the user saves a board with a group of 40% that holds an object of 50% and opens the file
- **THEN** both have the opacity they had
