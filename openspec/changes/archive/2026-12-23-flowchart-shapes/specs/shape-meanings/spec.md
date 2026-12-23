# shape-meanings Delta

## MODIFIED Requirements

### Requirement: Groups in the chooser
Wherever the kind of a shape can be chosen, the shapes SHALL stand in four groups: "What happens" with
start / end, step and decision; "What exists" with person, system, data store and document; "Plain
shapes"; and "More shapes". The tool's row and the quick bar's menu SHALL show the names of the seven.

#### Scenario: The row of the shape tool
- **WHEN** the user presses R
- **THEN** the row shows the four groups with their headings, and the rectangle under "Plain shapes" is pressed

#### Scenario: A meaning at the end of an arrow
- **WHEN** the user drags an arrow from a dot of a step to the empty board and picks Decision
- **THEN** a decision is at the arrow's end, open for writing
