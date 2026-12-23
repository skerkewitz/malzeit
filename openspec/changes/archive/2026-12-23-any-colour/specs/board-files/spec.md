## ADDED Requirements

### Requirement: Colours in a file
A file SHALL hold the colour of each object as `#rrggbb` or `#rrggbbaa`, and that of a frame's grid as
`#rrggbb` beside its opacity. Files saved before format version 17 hold only the colours malzeit offered
then and SHALL open unchanged. A malzeit that knows no higher version than 16 SHALL refuse the file, as any
file of a newer malzeit.

#### Scenario: Save and open free colours
- **WHEN** the user saves a board with a line in `#7048e880` and a note in `#5f3dc4`, starts a new board and opens the file
- **THEN** both have their colours again
