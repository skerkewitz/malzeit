## ADDED Requirements

### Requirement: Words for a new arrow
After a connector with a head was drawn with the connector tool and both its ends stick to objects, malzeit SHALL
offer the words yes, no, calls, reads, writes, sends and depends on for it (see "Words in the connector
tool's row" in `tool-selection`). Picking one SHALL make it the text on the arrow's line, as one change
of its own, and the tool SHALL stay active. Other new connectors SHALL get no offer. Others in a room
SHALL see the word and not the offer.

#### Scenario: Pick a word
- **WHEN** the user draws an arrow from one rectangle to another and clicks "reads"
- **THEN** the arrow shows "reads" on its line, the connector tool is still active, and Ctrl+Z takes away the word and leaves the arrow

#### Scenario: Several arrows in a row
- **WHEN** the user draws three arrows between rectangles, one after the other, without picking a word
- **THEN** the board has three arrows without a text, and a click on "calls" then labels only the third

#### Scenario: Arrows and lines without an offer
- **WHEN** the user draws an arrow that ends on the empty board, and then a line without a head between two rectangles
- **THEN** no words are offered after either

#### Scenario: A word in a room
- **WHEN** Anna draws an arrow between two rectangles in a room and picks "sends"
- **THEN** Ben's board shows the arrow with "sends", and Ben was offered no words

### Requirement: When the offer ends
The offer SHALL last until the user presses on the board with the tool, picks a word, presses Escape or
picks another tool, or until the arrow is gone. It SHALL NOT end by time.

#### Scenario: Escape ends the offer
- **WHEN** words are offered for a new arrow and the user presses Escape
- **THEN** no words are offered, and the arrow has no text

#### Scenario: Undo the arrow
- **WHEN** words are offered for a new arrow and the user presses Ctrl+Z
- **THEN** the arrow is gone and no words are offered

#### Scenario: Another tool ends the offer
- **WHEN** words are offered for a new arrow and the user presses `R`, then `A`
- **THEN** the shape tool was picked, and no words are offered

### Requirement: A word of one's own
While words are offered, Enter SHALL open the text on the arrow's line for writing, and letters SHALL stay
the keys of the tools. The connector tool SHALL stay active, and the next press on the board SHALL end
writing and start the next connector.

#### Scenario: Write a word of one's own
- **WHEN** the user draws an arrow between two rectangles, presses Enter, types "asks" and then drags from one rectangle to a third
- **THEN** the first arrow shows "asks", and a second arrow is drawn
