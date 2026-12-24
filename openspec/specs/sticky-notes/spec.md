# sticky-notes Specification

## Purpose

Collecting ideas on the board as short notes: one thought per coloured square, quick to place
and easy to tell apart from the sketch around them.

## Requirements

### Requirement: Click to place a note
With the note tool, a click on the canvas where there is no note SHALL place a square note,
200 canvas units on each side, centred on the pointer, in the selected note colour, and open
it for writing.

#### Scenario: Place a note
- **WHEN** the note tool is active and the user clicks on an empty spot
- **THEN** a yellow square note appears centred on that spot, and what the user types appears in it

### Requirement: Several lines in a note
Enter SHALL start a new line in the note's text.

#### Scenario: Two lines
- **WHEN** the user types "one", presses Enter and types "two" in a note
- **THEN** the note shows "one" and "two" on two lines

### Requirement: Finish writing a note
Escape, or a click on the canvas outside the note, SHALL finish writing. The click that
finishes a note SHALL NOT place a new one. A note SHALL stay on the board when its text is
empty.

#### Scenario: Click outside
- **WHEN** the user is writing in a note and clicks elsewhere on the canvas
- **THEN** writing ends, the note keeps its text, and no new note appears

#### Scenario: Empty note
- **WHEN** the user places a note and presses Escape without typing
- **THEN** the empty note stays on the board

### Requirement: Change a note
With the note tool, a click on a note SHALL open it for writing, with the caret at the end of
its text.

#### Scenario: Fix a typo
- **WHEN** the note tool is active and the user clicks on the note "APi"
- **THEN** the note opens with "APi" in it, and after changing it to "API" and pressing Escape the note shows "API"

### Requirement: Text fits the note
A note's text SHALL be centred in the note vertically, and horizontally when Markdown is off
(see "Markdown notes are aligned left"). It SHALL wrap at spaces to the note's width; a word
longer than a line SHALL be broken. The text SHALL be shown at the largest size, up to a fixed
maximum, at which all of it fits inside the note, also while it is being typed. No part of the
text SHALL reach outside the note.

#### Scenario: Short text
- **WHEN** a note with Markdown off holds the word "API"
- **THEN** the word is shown in the middle of the note at the maximum size

#### Scenario: Long text
- **WHEN** the user types a sentence of forty words into a note
- **THEN** the whole sentence is visible inside the note, in smaller letters than "API" in another note

### Requirement: Note colours
malzeit SHALL offer six note colours in place of the line colours while the note tool is active
and while only notes are selected (where, see "Style in the inspector" in `inspector` and "What
the quick bar holds" in `quick-bar`): yellow `#ffec99`, orange `#ffd8a8`, pink `#fcc2d7`, purple
`#d0bfff`, blue `#a5d8ff` and green `#b2f2bb`, and all others behind a button (see "The palette" in
`drawing-style`). Yellow SHALL be selected when the page loads. No widths SHALL be offered for notes.

#### Scenario: Pick a note colour
- **WHEN** the note tool is active and the user clicks pink in the inspector, then places a note
- **THEN** the note is pink

#### Scenario: Back to the pen
- **WHEN** red is the line colour, the user picks the note tool and pink, then picks the pen
- **THEN** the inspector shows the line colours with red selected, and the pen draws in red

### Requirement: Recolour the open note
While a note is open for writing, picking a note colour SHALL change the colour of that note.

#### Scenario: Recolour a note
- **WHEN** the user clicks on a yellow note with the note tool and then picks blue in the inspector
- **THEN** the note turns blue, and stays blue after writing ends

### Requirement: Notes are filled
A note SHALL cover what was drawn before it in the area it takes up. What is drawn after it
SHALL show on top of it.

#### Scenario: Stroke across a note
- **WHEN** the user places a note and then draws a stroke across it with the pen
- **THEN** the stroke is visible on the note

#### Scenario: Note over a stroke
- **WHEN** the user draws a short stroke and then places a note over it
- **THEN** the stroke is hidden under the note

### Requirement: Notes belong to the canvas
Notes and their text SHALL stay at their place on the canvas and scale with the zoom, also
while a note is open for writing.

#### Scenario: Zoom while writing in a note
- **WHEN** the user is writing in a note and turns the wheel
- **THEN** the view zooms, and the note and its text stay over the same place on the canvas at the new size

### Requirement: Notes and kept proportions
A new note SHALL NOT keep its proportions, so that it can be resized freely as before. A note
whose Keep proportions is switched on (see `inspector`) SHALL keep them (see "Keep proportions"
in `move-and-resize`).

#### Scenario: A square note stays square
- **WHEN** a note that keeps its proportions is selected and the user drags its bottom right handle 100 pixels right
- **THEN** the note is still square, and its text fits it again

### Requirement: Markdown notes are aligned left
A note with Markdown on (see `formatted-text`) SHALL align its lines left inside its padding, also
while it is open for writing, list items indented by their level and their wrapped lines under their
text. Its body text SHALL be at most as large as a plain note's; headings may be larger.

#### Scenario: A Markdown note is aligned left
- **WHEN** the user writes "a" and "longer line" on two lines of a new note and presses Escape
- **THEN** both lines start at the same distance from the note's left edge

### Requirement: Text on a dark note
The text in a note SHALL be dark (`#1e1e1e`), and white on a dark colour, also while it is written. A see-through
colour SHALL count as it looks on white.

#### Scenario: A dark note
- **WHEN** a note with the text "API" is selected and the user types `#5f3dc4` into the picker's Hex
- **THEN** the note is dark violet and its text is white, and dark again after the user picks yellow

### Requirement: The name in the interface
The interface SHALL call a sticky note "Note", and several "notes", in every control, menu, heading and message, and for
screen readers.

#### Scenario: One name everywhere
- **WHEN** the user picks the note tool, places a note, selects it and draws an arrow from one of its dots to the empty board
- **THEN** the toolbar, the inspector's heading for new notes and for the selected note, and the menu at the arrow's end all say Note
