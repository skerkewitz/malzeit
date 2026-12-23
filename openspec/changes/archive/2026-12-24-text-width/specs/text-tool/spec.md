## MODIFIED Requirements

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

## ADDED Requirements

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
