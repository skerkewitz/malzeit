# Spec Delta

## ADDED Requirements

### Requirement: Show the whole board
`1` and a button (see "The controls at the bottom left" in `page-layout`) SHALL show all objects, centred, at the zoom that fits them into the window with a margin, at 100% at most. On an empty board
they SHALL go back to the start: 100%, with the origin in the top left corner. They SHALL stop following a person as zooming with the wheel does (see `presence`), and SHALL work whether the
overview map shows or not (see `overview-map`).

#### Scenario: Show the whole board
- **WHEN** two notes are five windows apart and the user presses 1
- **THEN** both are in the window, with the middle between them at its centre

#### Scenario: A small board stays at 100%
- **WHEN** the board has one small note, the zoom is 300% and the user clicks the button that shows the whole board
- **THEN** the zoom is 100% and the note is in the middle

#### Scenario: Show an empty board
- **WHEN** the board is empty, the user has panned and zoomed, and presses 1
- **THEN** the view is as in a new board

### Requirement: Show the selection
`2` and a button SHALL show the selected objects, centred, at the zoom that fits them into the window with room for the quick bar around them, at 200% at most, and SHALL stop following a person. With
nothing selected the key SHALL do nothing, and the button SHALL be off and say that nothing is selected.

#### Scenario: Show the selection
- **WHEN** one of two notes far apart is selected and the user presses 2
- **THEN** the note is in the middle of the window at 200%, still selected, and its quick bar does not lie over it

#### Scenario: Show a large selection
- **WHEN** the user selects all of a board larger than the window and presses 2
- **THEN** all of it is in the window

#### Scenario: Nothing to show
- **WHEN** nothing is selected and the user presses 2, and rests the pointer on the button
- **THEN** the view stays, and the tooltip says that nothing is selected
