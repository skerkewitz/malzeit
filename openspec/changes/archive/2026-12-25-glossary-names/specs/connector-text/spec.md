# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Words for a new arrow without the row`
- TO: `### Requirement: Words for a new arrow without the tool option bar`

## MODIFIED Requirements

### Requirement: Words for a new arrow
While the tool selection lock is on, malzeit SHALL offer the words yes, no, calls, reads, writes, sends and depends
on for a new connector with a head whose ends both stick to objects (see "Words in the connector tool's
tool option bar" in `tool-selection`). Picking one SHALL make it the text on the arrow's line, as one change of its own,
and the tool SHALL stay active. Other new connectors SHALL get no offer. Others in a room SHALL see the word
and not the offer.

#### Scenario: Pick a word
- **WHEN** the tool selection lock is on and the user draws an arrow from one rectangle to another and clicks "reads"
- **THEN** the arrow shows "reads" on its line, the connector tool is still active, and Ctrl+Z takes away the word and leaves the arrow

#### Scenario: Several arrows in a row
- **WHEN** the tool selection lock is on and the user draws three arrows between rectangles, one after the other, without picking a word
- **THEN** the board has three arrows without a text, and a click on "calls" then labels only the third

#### Scenario: Arrows and lines without an offer
- **WHEN** the user draws an arrow that ends on the empty board, and then a line without a head between two rectangles
- **THEN** no words are offered after either

#### Scenario: A word in a room
- **WHEN** Anna, with the tool selection lock on, draws an arrow between two rectangles in a room and picks "sends"
- **THEN** Ben's board shows the arrow with "sends", and Ben was offered no words

### Requirement: Words for a new arrow without the tool option bar
While the tool selection lock is off, a new connector is selected once it is drawn (see "Back to Select after use" in
`tool-selection`), and its quick bar SHALL offer the same words under Word.

#### Scenario: Word for a new arrow
- **WHEN** the tool selection lock is off, and the user draws an arrow between two rectangles and picks "reads" under Word in the quick bar
- **THEN** the arrow shows "reads" on its line
