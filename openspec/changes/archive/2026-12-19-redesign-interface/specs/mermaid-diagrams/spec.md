## ADDED Requirements

### Requirement: Where the source editor opens
The source editor SHALL open beside the diagram when there is room, so that the diagram stays in
sight while its source is edited, and otherwise in the middle of the page. Besides the ways
named in "Source editor", Edit source in the quick bar (see `quick-bar`) SHALL open it too.

#### Scenario: Beside the diagram
- **WHEN** a diagram on the left half of the board is selected and the user clicks Edit source in its quick bar
- **THEN** the editor opens to the right of the diagram, and the diagram stays visible

#### Scenario: No room beside it
- **WHEN** a diagram fills most of the board and the user double-clicks it
- **THEN** the editor opens in the middle of the page
