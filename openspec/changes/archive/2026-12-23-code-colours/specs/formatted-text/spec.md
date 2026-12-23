## MODIFIED Requirements

### Requirement: The background of a code block
A code block SHALL lie on one background as wide as the text's area, and in a text, whose lines do
not wrap, as wide as its widest line. The background SHALL be a faint shade of what is below it, and solid
for code in colours (see "Colours in a code block"). The code SHALL be aligned left also where the text is
centred.

#### Scenario: A code block in a centred shape
- **WHEN** the user writes "Run", "```", "npm ci" and "```" on four lines of a new rectangle and presses Escape
- **THEN** "Run" is centred, and "npm ci" starts at the left on a background as wide as the rectangle's text area

## ADDED Requirements

### Requirement: Colours in a code block
In a code block in a known language (see "Languages with colours") keywords, texts, numbers, comments,
annotations and the names in JSON SHALL show in a colour each. What a text holds in `${…}` SHALL have the
text's colour. Each colour SHALL have a contrast of at least 4.5 to 1 with the block's background.

#### Scenario: Gosu in colours
- **WHEN** a note shows a code block in `gosu` with the line `property get Name() : String { return "x" } // y`
- **THEN** "property", "get" and "return" have the colour of keywords, `"x"` that of texts and "// y" that of comments

#### Scenario: Colours on a dark note
- **WHEN** a dark note and a yellow note show the same code block in `java`
- **THEN** both show it on the same background in the same colours

### Requirement: Languages with colours
The word after the opening fence SHALL name the language, in small or capital letters: Gosu (`gosu`, `gs`),
Java (`java`), SQL (`sql`), JSON (`json`), JavaScript (`js`, `javascript`, `jsx`) and TypeScript (`ts`,
`typescript`, `tsx`). A block in another language, or without one, SHALL have no colours.

#### Scenario: Each language has colours
- **WHEN** a note shows a code block in each of `java`, `sql`, `json`, `js` and `ts`
- **THEN** each of them shows words in more than one colour

#### Scenario: An unknown language
- **WHEN** a note shows a code block in `sh` with the line `if true`
- **THEN** all of it has the colour of the note's text, on the faint background
