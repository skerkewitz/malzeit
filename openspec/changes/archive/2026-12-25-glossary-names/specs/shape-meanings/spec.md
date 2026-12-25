# Spec Delta

## MODIFIED Requirements

### Requirement: Groups in the chooser
Wherever the kind of a shape can be chosen, the shapes SHALL stand in four groups: "What happens" with
start / end, step and decision; "What exists" with person, system, data store and document; "Plain
shapes"; and "More shapes". The tool option bar and the quick bar's menu SHALL show the names of the seven.

#### Scenario: The tool option bar of the shape tool
- **WHEN** the user presses R
- **THEN** the tool option bar shows the four groups with their headings, and the rectangle under "Plain shapes" is pressed

#### Scenario: A meaning at the end of an arrow
- **WHEN** the user drags an arrow from a connect dot of a step to the empty board and picks Decision
- **THEN** a decision is at the arrow's end, open for writing

### Requirement: Meanings in tooltips
Where a shape with a meaning is a button with a tooltip, the tooltip's second line SHALL be the sentence of the
help.

#### Scenario: What a data store is
- **WHEN** the shape tool is active and the pointer rests on Data store in the tool option bar
- **THEN** the tooltip shows "Data store" and "Where data is kept"
