## ADDED Requirements

### Requirement: Word in the quick bar
When the selection holds only connectors, the quick bar SHALL also hold Word, which opens a menu with the
words of "Words for a new arrow" (`connector-text`), the one the connectors share marked, and for one
connector Own… (Enter), which opens the text on its line. A word SHALL replace the text on the line of
every connector of the bar.

#### Scenario: Change the word of an arrow
- **WHEN** an arrow with the text "reads" is selected and the user picks "writes" from Word in its quick bar
- **THEN** the arrow shows "writes", and Word marks "writes"

#### Scenario: One word for several connectors
- **WHEN** a loose arrow and a line are selected and the user picks "depends on" from Word
- **THEN** both show "depends on", the menu had no Own…, and one Ctrl+Z takes both words away

#### Scenario: Own word from the quick bar
- **WHEN** one arrow is selected and the user picks Own… from Word and types "asks"
- **THEN** the arrow shows "asks"

## MODIFIED Requirements

### Requirement: Connectors in the quick bar
When the selection holds only connectors, the quick bar SHALL also hold the start head, the
route and the end head, each as a button that shows the connectors' common value and opens the
choices in a small menu below the button, which closes after a pick (see "Connector style" in
`drawing-style`). The line style SHALL be only in the inspector.

#### Scenario: Two arrows
- **WHEN** a straight arrow and a curved arrow are selected
- **THEN** the quick bar shows the start head none, the route with none selected, the end head an open arrow, the line colour, the widths, Word, and Delete

#### Scenario: End head from the quick bar
- **WHEN** a line is selected and the user picks the filled triangle from the quick bar's end head
- **THEN** the line ends in a filled triangle

#### Scenario: A connector and a rectangle
- **WHEN** an arrow and a rectangle are selected
- **THEN** the quick bar shows the line colour, the widths and Delete, and no heads or route
