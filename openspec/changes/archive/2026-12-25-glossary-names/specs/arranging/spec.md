# Spec Delta

## MODIFIED Requirements

### Requirement: Inside a group
A double-click on an object in a group SHALL go one group further in and pick the object, or the
group it is in there. While something is picked inside a group, a dashed group border SHALL show around that
group, and clicks on its other objects SHALL pick within it. Escape SHALL go back from inside a
group to the whole group. A click outside the group SHALL leave it.

#### Scenario: Into a group
- **WHEN** a rectangle and a note are a group and the user double-clicks the note, then double-clicks it again
- **THEN** after the first double-click the note alone is selected, and after the second it is open for writing

#### Scenario: Change one member
- **WHEN** the user has double-clicked a rectangle of a group and clicks another rectangle of it and picks red
- **THEN** only the second rectangle is red, and the group is still a group

#### Scenario: Back out with Escape
- **WHEN** one object of a group is selected and the user presses Escape twice
- **THEN** after the first Escape the whole group is selected, and after the second nothing
