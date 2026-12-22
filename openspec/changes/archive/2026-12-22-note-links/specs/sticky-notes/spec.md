## ADDED Requirements

### Requirement: Links in a note
In a note with Markdown on, `[text](address)` SHALL show "text" as a link to the address, and a
web address written out, starting with `http://`, `https://` or `www.`, SHALL be a link to itself,
`www.` addresses opened with `https://`. Punctuation at the end of a written-out address that
closes the sentence SHALL NOT belong to it. A link SHALL be underlined in the note's text
colour, also in a heading or in bold. Plain notes and notes open for writing SHALL show
addresses as typed.

#### Scenario: A written-out address
- **WHEN** the user writes "see www.example.com." in a new note and presses Escape
- **THEN** "www.example.com" is underlined as a link to "https://www.example.com/", and the full stop is not

### Requirement: Allowed addresses
Only `http:`, `https:` and `mailto:` addresses SHALL become links, since boards come from files
and from other people. `[text](address)` with any other address, such as `javascript:`, `data:`
or `file:`, SHALL show as typed and SHALL NOT open.

#### Scenario: An address that is not allowed
- **WHEN** a note with Markdown on holds "[x](javascript:alert(1))"
- **THEN** the note shows "[x](javascript:alert(1))" as typed, with no link

### Requirement: Opening a link
With Select or Lasso active, Ctrl+click or Cmd+click on a link SHALL open its address in a new
tab, which cannot reach malzeit's page, and SHALL leave the selection and the board as they
were. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a link SHALL do what they do on the rest of the note. Resting the pointer on a link SHALL show a
hand and a tooltip with the address and the click that opens it.

#### Scenario: Open a link
- **WHEN** a note with Markdown on shows "plan" from "[plan](https://example.com/plan)", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab, and the selection does not change

#### Scenario: A click on a link selects the note
- **WHEN** a note shows the link "plan" and the user clicks "plan" without Ctrl or Cmd
- **THEN** the note is selected, and no tab opens

#### Scenario: The address of a link
- **WHEN** a note shows the link "plan" to "https://example.com/plan" and the user rests the pointer on "plan" with Select active
- **THEN** the pointer is a hand, and a tooltip shows "https://example.com/plan" and Ctrl+click
