# Spec Delta

## MODIFIED Requirements

### Requirement: What is selected after writing
After Escape ends writing, naming, cropping or the editor of a mind map or diagram, the object it was about SHALL be the only one
selected, whatever its kind and however it was opened, if it is still on the board. A press on the board that ends one of them SHALL do what it does at any
other time: on the empty board nothing SHALL be selected afterwards, and on another object that one. For a text or note tool that the
user keeps, see "Tool selection lock" in `tool-selection`.

#### Scenario: Escape, then Delete
- **WHEN** the user opens a note, text, shape, connector or frame's name with a double-click or Enter, presses Escape and then Delete
- **THEN** the object was selected after Escape and is gone from the board

#### Scenario: Escape after a mind map or cropping
- **WHEN** the user edits a mind map or crops an image, presses Escape and then Delete
- **THEN** the map or the image is gone from the board

#### Scenario: A press on the empty board
- **WHEN** the user opens a note, text, shape, connector or frame's name and presses on the empty board
- **THEN** writing ends and nothing is selected

#### Scenario: A press on another object
- **WHEN** the user opens a note, text, shape, connector or frame's name and clicks a rectangle beside it
- **THEN** writing ends and only the rectangle is selected

#### Scenario: An emptied text
- **WHEN** the user opens a text with Select, deletes all of it and presses Escape
- **THEN** the text is gone and nothing is selected
