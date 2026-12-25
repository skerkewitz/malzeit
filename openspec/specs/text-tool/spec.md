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
A text with Markdown on SHALL show its text formatted as `formatted-text` says, aligned left. Without a
width its lines SHALL break only where typed. A text without marks, lists and links SHALL look the same with Markdown
on or off.

#### Scenario: A bold word in a text
- **WHEN** the user writes "ship **today**" with the text tool and presses Escape
- **THEN** the text shows "ship today" with "today" bold, without the stars

#### Scenario: A list in a text
- **WHEN** the user writes "- a" with the text tool, presses Enter and types "b"
- **THEN** the field shows "- a" and "- b" on two lines, and after Escape the text shows two bullets

### Requirement: Headings in a text
The size of a text with Markdown on SHALL be that of its body; headings SHALL be as much larger as in
a note (see "The size of headings" in `formatted-text`). The text SHALL take up the room of its formatted lines for selecting, aligning and
connectors, and resizing it SHALL scale all of them.

#### Scenario: A heading in a text
- **WHEN** the user writes "# Plan" and "ship" on two lines of a text of size 24 and presses Escape
- **THEN** "Plan" is bold and larger than "ship", "ship" has the size 24, and the selection border of the text encloses both lines

### Requirement: The width of a text
A text SHALL have no width until it is given one, and then be as wide as its longest line. A text with a width
SHALL wrap its lines at that width, plain or Markdown, and be as high as its lines need; typed line breaks SHALL
stay. A word longer than the width SHALL break. Long lines of code SHALL do what `formatted-text` says. Where the
width is set, see "The sides of a text" in `move-and-resize` and "Text width in the inspector" in `inspector`.

#### Scenario: A caption wraps
- **WHEN** a text of one long line is given a width of half its length
- **THEN** it shows on several lines of the same size, none wider than the width, and connectors, frame and exports take the new box

#### Scenario: A long word breaks
- **WHEN** a text holds a word three times as long as its width
- **THEN** the word goes on over several lines, and all of it shows

#### Scenario: Formatted text wraps
- **WHEN** a Markdown text with a list item longer than its width is on the board
- **THEN** the item goes on below, lined up behind its bullet

### Requirement: Writing in a text with a width
While a text with a width is open for writing, its field SHALL have that width and grow downwards. A text that shows
as typed SHALL wrap there at the same places as on the board, also after the hyphen of a word.

#### Scenario: Write on in a caption
- **WHEN** the user opens a text with a width, types more words, some with hyphens, and presses Escape
- **THEN** the lines break on the board where they broke in the field, and the text has the same width as before

### Requirement: A text at an angle
While a text at an angle is written, it SHALL be upright in its field, about its middle and at the size it has, and go back to its
angle when writing ends. When its words, its size, its font or its width change, its upper left corner as seen in its own
upright directions SHALL stay where it is on the board, so that a label grows along itself.

#### Scenario: Write in a text that runs upwards
- **WHEN** the user double-clicks a text at 270°
- **THEN** its field is upright at the middle of the text, and after Escape the text is at 270° again

#### Scenario: A label grows along itself
- **WHEN** a text runs upwards beside a table and the user writes another word at its end
- **THEN** its lower end on the board and the distance to the table are as before, and it reaches further up
