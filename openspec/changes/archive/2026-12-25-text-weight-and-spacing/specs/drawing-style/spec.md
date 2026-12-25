## ADDED Requirements

### Requirement: Weights
Texts and the text in shapes SHALL have one of three weights: Regular, Medium or Semibold, a step each on the way to bold. A
pick SHALL set the selected texts and shapes in it as one change. In the system's font a weight it lacks SHALL show as
the nearest it has. Notes, connectors and diagrams SHALL have no weight.

#### Scenario: Pick a weight
- **WHEN** the user picks Semibold for a text and a note selected together, and then undoes it
- **THEN** the text is set in semibold and wider than before, the note is unchanged, and the undo makes the text regular again

### Requirement: Letter spacing
Texts and the text in shapes SHALL have a letter spacing from -5% to 50% of the text size, 0 at first. It SHALL lie
between the letters and not after the last one of a line, so that a centred line stays in the middle. Lines SHALL wrap,
shrink and make a shape grow by their spaced width, and the field while writing SHALL break them at the same places.
Notes, connectors and diagrams SHALL have none.

#### Scenario: Space a title
- **WHEN** a text "TITLE" of size 24 gets a letter spacing of 50%
- **THEN** it is wider by four times 12, and twice as wide in all when its size is doubled

#### Scenario: A spaced text in the middle
- **WHEN** a shape has a centred text with a letter spacing of 50%
- **THEN** the text has as much room on its left as on its right, on the board and in the field while writing

#### Scenario: Spaced text needs more room
- **WHEN** a shape that shrinks its text, one that grows with it and a text with a width get a letter spacing of 30%
- **THEN** the first text is smaller, the second shape is taller, and the third text has more lines

#### Scenario: Write in a spaced text
- **WHEN** the user opens a text with a width and a letter spacing of 20%
- **THEN** the field has the same letter spacing and as many lines as the board shows

### Requirement: Letter spacing and joined scripts
A text with a letter of a script that joins its letters, such as Arabic, SHALL show without letter spacing. It SHALL keep
the value, and show with it once no such letter is in it.

#### Scenario: Arabic stays joined
- **WHEN** an Arabic text and a Latin one get a letter spacing of 30%
- **THEN** the Arabic one is as wide as before and the Latin one is wider

### Requirement: Letter spacing in older browsers
A browser that cannot space letters on a canvas, as Safari before 18.4 and Firefox before 115, SHALL show every text without
letter spacing, on the board, in the field and in exports. The objects SHALL keep their values, and nothing else SHALL change.

#### Scenario: A browser without letter spacing
- **WHEN** a board with a spaced text opens in a browser whose canvas has no letter spacing
- **THEN** the text shows as wide as without it, can be written in, and still has its letter spacing in a saved file

### Requirement: Weight and letter spacing of new objects
New texts and shapes SHALL take over the weight and the letter spacing picked last for a text, a shape or one of their
tools. New notes and connectors SHALL have neither.

#### Scenario: The next title
- **WHEN** the user picks Medium and a letter spacing of 10% for a text and then makes a text, a shape and an arrow
- **THEN** the text and the shape are medium with a letter spacing of 10%, and the arrow has neither
