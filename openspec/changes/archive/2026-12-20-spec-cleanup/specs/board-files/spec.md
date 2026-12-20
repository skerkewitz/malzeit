## MODIFIED Requirements

### Requirement: File name
A saved file SHALL take the board's name: the name given in the name field (see "Rename the
board" in `page-layout`), or else the name of the file that was last opened or saved on this
board, or, for a board never opened from a file, saved or named, `malzeit-` followed by the
local date and time, `YYYY-MM-DD-HHMM`, and `.malzeit`. Where the file goes and whether the
browser asks SHALL be left to the browser.

#### Scenario: New board
- **WHEN** the user saves a new board at 14:30 on 18 December 2026
- **THEN** the file is named `malzeit-2026-12-18-1430.malzeit`

#### Scenario: Opened board
- **WHEN** the user opens `architecture.malzeit`, changes it and saves
- **THEN** the file is named `architecture.malzeit`

#### Scenario: Saved again
- **WHEN** the user saved a new board at 00:04 and saves it again at 19:27
- **THEN** the second file is named like the first, `malzeit-2026-12-19-0004.malzeit`
