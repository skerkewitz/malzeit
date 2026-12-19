## MODIFIED Requirements

### Requirement: Export dialog
Ctrl+Shift+E (Command+Shift+E on macOS) and Export in the menu (see `page-layout`) SHALL open the
export dialog, also while a text or note is open, which is finished first. The dialog SHALL say
what will be exported and offer the background, Copy image, Download PNG, Download SVG and
Cancel. Cancel and Escape SHALL close it without exporting; a download or a copy SHALL close it
too.

#### Scenario: Open with the key
- **WHEN** the board has a rectangle and the user presses Ctrl+Shift+E
- **THEN** the export dialog opens and says that the whole board will be exported

#### Scenario: Open from the menu
- **WHEN** the board has a rectangle and the user chooses Export in the menu
- **THEN** the export dialog opens

#### Scenario: Export while writing
- **WHEN** the user is writing "API" in a new note and presses Ctrl+Shift+E
- **THEN** the note is finished with the text "API", and the export dialog opens

#### Scenario: Cancel
- **WHEN** the user selects a rectangle, opens the export dialog and presses Escape
- **THEN** the dialog closes, nothing is downloaded or copied, and the rectangle is still selected

#### Scenario: Keys in the dialog
- **WHEN** a rectangle is selected, the export dialog is open and the user presses Delete and `R`
- **THEN** the rectangle is still on the board and selected, and the tool has not changed
