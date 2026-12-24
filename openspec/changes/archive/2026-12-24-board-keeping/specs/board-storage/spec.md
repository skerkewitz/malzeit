## ADDED Requirements

### Requirement: Saving and renaming in several tabs
Saving, renaming and moving the view do not change the board: in a tab whose board is older than the kept
one they SHALL leave the kept board as it is, with its own name and saved state. The name given in such a
tab SHALL stay there, and SHALL be kept with that tab's board once the board changes there. In a tab that
shows the kept board, the name and the saved state SHALL be kept, whichever tab was opened last.

#### Scenario: Save and rename in an older tab
- **WHEN** the user draws a stroke in tab A, opens tab B, draws a rectangle there and names the board "newer", then saves in tab A, names the board there "older", and opens malzeit in a third tab
- **THEN** the third tab shows the stroke and the rectangle with the name "newer"

#### Scenario: Rename in a tab with the same board
- **WHEN** the user draws a stroke in tab A, opens tab B, which shows it, and names the board "plan" in tab A
- **THEN** the browser keeps the board with the name "plan"
