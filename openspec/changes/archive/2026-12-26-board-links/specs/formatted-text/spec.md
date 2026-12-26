# Spec Delta

## MODIFIED Requirements

### Requirement: Allowed addresses
Only `http:`, `https:` and `mailto:` addresses and those of objects (see "Links on the board") SHALL become links, since
boards come from files and from other people. `[text](address)` with any other address, such as `javascript:`, `data:`
or `file:`, SHALL show as typed and SHALL NOT open.

#### Scenario: An address that is not allowed
- **WHEN** a note with Markdown on holds "[x](javascript:alert(1))"
- **THEN** the note shows "[x](javascript:alert(1))" as typed, with no link

### Requirement: Opening a link
With Select or Lasso active, Ctrl+click or Cmd+click on a link to a web or mail address SHALL open it in a new
tab, which cannot reach malzeit's page, and SHALL leave the selection and the board as they
were. Both keys SHALL count on every system. A click without them, a drag and a double-click on
a link SHALL do what they do on the rest of the object. Resting the pointer on a link SHALL show a
tooltip with the address and the click that opens it, and a hand while Ctrl or Cmd is held.

#### Scenario: Open a link
- **WHEN** a note with Markdown on shows "plan" from "[plan](https://example.com/plan)", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab, and the selection does not change

#### Scenario: A click on a link selects the note
- **WHEN** a note shows the link "plan" and the user clicks "plan" without Ctrl or Cmd
- **THEN** the note is selected, and no tab opens

#### Scenario: The address of a link
- **WHEN** a note shows the link "plan" to "https://example.com/plan" and the user rests the pointer on "plan" with Select active
- **THEN** a tooltip shows "https://example.com/plan" and Ctrl+click, and the pointer is a hand once the user holds Ctrl

## ADDED Requirements

### Requirement: Links on the board
With Markdown on, `[text](#…)` with the ID of an object after the hash, or the first eight characters of the ID, SHALL show "text" as a link
to that object on the same board. The name of an object SHALL NOT be an address. While writing and with Markdown off it SHALL show as typed.

#### Scenario: A link to an object
- **WHEN** the user writes "[Retro](#3f2a91bc)" in a new note and presses Escape, and a frame has an ID that starts with these characters
- **THEN** the note shows "Retro" underlined as a link

#### Scenario: A name is no address
- **WHEN** a note with Markdown on holds "[Retro](#Retro)" and a frame is named Retro
- **THEN** the note shows "[Retro](#Retro)" as typed, with no link

### Requirement: Going to an object by a link
Ctrl+click or Cmd+click on a link to an object SHALL move the view to it as to a hit of the search (see "The view goes to a hit" in
`board-search`), wherever a web link opens. It SHALL open no tab, and leave the selection, the board and the views of the others as they were. It SHALL end
following a person (see `presence`).

#### Scenario: Go to a frame
- **WHEN** a note shows a link to a frame far outside the window, Select is active and the user Ctrl+clicks the link
- **THEN** the frame is in sight at the same zoom, nothing is selected, the board has not changed and no tab opens

#### Scenario: Go to an object in Zen Mode
- **WHEN** a note shows a link to a shape outside the window, and the user switches Zen Mode on and Ctrl+clicks the link
- **THEN** the shape is in sight, and Zen Mode stays on

#### Scenario: Going to an object ends following
- **WHEN** Anna follows Stefan and Ctrl+clicks a link to an object
- **THEN** she follows him no more, and Stefan's view has not moved

### Requirement: Where a link on the board leads
Resting the pointer on a link to an object SHALL show a tooltip with the target's name and the click. The name SHALL be that of a frame, the
first line of the object's text, or else its kind.

#### Scenario: The target in the tooltip
- **WHEN** a note shows the link "topics" to a frame named "Retro" and the user rests the pointer on "topics" with Select active
- **THEN** a tooltip shows "Go to", "Retro" and Ctrl+click

### Requirement: Dead links
A link to an object that is not on the board SHALL be faint with a dashed line, its tooltip SHALL say that the object is not on this board, and
Ctrl+click on it SHALL do nothing. The link SHALL work again when the object is back.

#### Scenario: The target is deleted
- **WHEN** a note shows a link to a shape, the user deletes the shape, rests the pointer on the link and Ctrl+clicks it
- **THEN** the link is fainter than before, the tooltip says that the object is not on this board, and neither the view, the selection nor the board changes

#### Scenario: The target comes back
- **WHEN** the user then undoes the deletion and Ctrl+clicks the link
- **THEN** the shape is in sight
