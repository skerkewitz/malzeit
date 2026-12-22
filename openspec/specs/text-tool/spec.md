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

### Requirement: Text belongs to the canvas
Text SHALL stay at its place on the canvas and scale with the zoom, also while it is being
written.

#### Scenario: Zoom while writing
- **WHEN** the user is writing a text and turns the wheel
- **THEN** the view zooms, and the field and its text stay over the same place on the canvas at the new size

### Requirement: Markdown in a text
A text with Markdown on SHALL show its text formatted as a note does (see "Marks inside a line",
"Headings and lists", "Links in a note", "Allowed addresses" and "Opening a link" in
`sticky-notes`), aligned left. Its lines SHALL break only where typed. While it is open for writing
it SHALL show its text as typed, with the keys of notes (see "Formatting keys while writing" and
"Lists continue on Enter" there). A text without marks, lists and links SHALL look the same with
Markdown on or off.

#### Scenario: A bold word in a text
- **WHEN** the user writes "ship **today**" with the text tool and presses Escape
- **THEN** the text shows "ship today" with "today" bold, without the stars

#### Scenario: A list in a text
- **WHEN** the user writes "- a" with the text tool, presses Enter and types "b"
- **THEN** the field shows "- a" and "- b" on two lines, and after Escape the text shows two bullets

### Requirement: Headings in a text
The size of a text with Markdown on SHALL be that of its body; headings SHALL be larger than it as in
a note. The text SHALL take up the room of its formatted lines for selecting, aligning and
connectors, and resizing it SHALL scale all of them.

#### Scenario: A heading in a text
- **WHEN** the user writes "# Plan" and "ship" on two lines of a text of size 24 and presses Escape
- **THEN** "Plan" is bold and larger than "ship", "ship" has the size 24, and the frame of the selected text encloses both lines

### Requirement: Markdown switch for texts
Every text SHALL have Markdown on or off. New texts, pasted ones included, SHALL have it on when the
page loads. The switch SHALL work as for shapes, which share it (see "Markdown switch for shapes" in
`shape-text`), and SHALL apply to a new text while it is being written. Texts that come from an older
malzeit SHALL have it off.

#### Scenario: Turn Markdown off for a text
- **WHEN** a text shows "today" in bold from "**today**", the user selects it and picks Plain in the inspector
- **THEN** the text shows "**today**", and Ctrl+Z shows "today" in bold again

### Requirement: Ticking a box in a text
A box in a text with Markdown on SHALL be ticked and unticked as one in a note, and the pointer SHALL
show the same on it (see "Ticking a box" and "What the pointer shows on a box" in `sticky-notes`). A
box in a locked text SHALL NOT be ticked; one in a grouped text SHALL.

#### Scenario: Tick a box in a text
- **WHEN** a text shows an empty box before "slides", Select is active and the user rests the pointer on the box and Ctrl+clicks it
- **THEN** a hand and the tooltip "Tick" show before the click, and after it the box is ticked and the selection does not change

#### Scenario: A box in a locked text
- **WHEN** a text with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty
