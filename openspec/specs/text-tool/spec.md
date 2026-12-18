# text-tool Specification

## Purpose

Writing labels and short notes onto the board, and changing them afterwards, without leaving
the canvas.

## Requirements

### Requirement: Click to write
With the text tool, a click on the canvas where there is no text SHALL open a field at that
point in which the user types. The text's top left corner SHALL be where the user clicked.

#### Scenario: Write a label
- **WHEN** the text tool is active, the user clicks on an empty spot and types "API"
- **THEN** "API" appears at that spot in the selected colour and size

### Requirement: Several lines
Enter SHALL start a new line in the text.

#### Scenario: Two lines
- **WHEN** the user types "one", presses Enter and types "two"
- **THEN** the text shows "one" and "two" on two lines

### Requirement: Finish writing
Escape, or a click on the canvas outside the field, SHALL finish the text. The click that
finishes a text SHALL NOT start a new one.

#### Scenario: Escape
- **WHEN** the user is writing a text and presses Escape
- **THEN** the field closes and the text stays on the board

#### Scenario: Click outside
- **WHEN** the user is writing a text and clicks elsewhere on the canvas
- **THEN** the field closes, the text stays on the board, and no new field opens

### Requirement: Empty text is not kept
A text that is empty or only white space when it is finished SHALL NOT be on the board.

#### Scenario: Open and close without typing
- **WHEN** the user clicks with the text tool and presses Escape without typing
- **THEN** nothing is added to the board

### Requirement: Change a text
With the text tool, a click on a text on the board SHALL open it for writing, with the caret
at the end. Emptying a text and finishing SHALL remove it.

#### Scenario: Fix a typo
- **WHEN** the text tool is active and the user clicks on the text "APi"
- **THEN** the field opens with "APi" in it, and after changing it to "API" and pressing Escape the board shows "API"

### Requirement: Keys go to the text while writing
While a text is being written, all keys SHALL go into the text: the tool keys, the space bar
and Ctrl+Z SHALL NOT act on the board.

#### Scenario: Space in a text
- **WHEN** the user is writing a text and types "a b"
- **THEN** the text is "a b" and the view does not pan

### Requirement: Text belongs to the canvas
Text SHALL stay at its place on the canvas and scale with the zoom, also while it is being
written.

#### Scenario: Zoom while writing
- **WHEN** the user is writing a text and turns the wheel
- **THEN** the view zooms, and the field and its text stay over the same place on the canvas at the new size
