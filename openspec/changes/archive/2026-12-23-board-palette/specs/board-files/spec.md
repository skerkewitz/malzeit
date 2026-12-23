## ADDED Requirements

### Requirement: The palette in a file
A file SHALL hold what the board's palette has other than malzeit's: the colours added, with their names and their
order, those taken out and those with another name. Opening a file SHALL bring its palette in place of the one
before, also in a room. A file without a palette, such as one of an older malzeit, SHALL open with malzeit's
colours. A board whose palette was changed SHALL NOT count as empty when another is about to take its place.

#### Scenario: The palette comes back
- **WHEN** the user adds `#7048e8` as "Brand", takes Red out, saves the board, starts a new board and opens the file
- **THEN** the palette has Brand and no Red

#### Scenario: Only the palette to lose
- **WHEN** the user adds Brand on an empty board and opens a file
- **THEN** malzeit asks whether to replace the unsaved changes

#### Scenario: A file without a palette
- **WHEN** the palette has Brand and the user opens a file saved by malzeit 0.10.0
- **THEN** the palette has malzeit's eighteen colours and no others
