# Delta: mermaid-diagrams

## ADDED Requirements

### Requirement: A source that is too long
A source SHALL have at most 50,000 characters. As soon as the text in the source editor or in the inspector's source box
is longer, the editor SHALL say so with the limit and the present length, and keep the text; the diagram SHALL keep its last
source that fits.

#### Scenario: Paste a source that is too long
- **WHEN** the user pastes a source of 53,000 characters into the source editor and then shortens it
- **THEN** the editor names 53,000 and 50,000 at once and keeps the text, the diagram stays as it was, and the shortened source reaches the board

### Requirement: What becomes of a source that is too long
When the source editor closes on a text that is too long, or another object is selected after one was typed in the inspector, a
message SHALL say what the diagram kept. The text SHALL be there again when the source is opened next, as long as the page is
open; a mind map SHALL open in the source editor then, as one with an error does. Discard SHALL drop the text and show the
diagram's source.

#### Scenario: Close the editor on a source that is too long
- **WHEN** the source editor has a text that is too long and the user presses Escape or clicks beside the diagram, and then opens the editor again
- **THEN** a message says that the diagram keeps its last source that fits, and the editor has the long text and says that it is too long

#### Scenario: Discard a source that is too long
- **WHEN** the source editor has a text that is too long and the user clicks Discard
- **THEN** the editor shows the diagram's source, and closing it shows no message

#### Scenario: A source that is too long in the inspector
- **WHEN** the user pastes a source that is too long into the inspector, clicks the empty board and selects the diagram again
- **THEN** the inspector says that it is too long, a message says what the diagram kept, and the inspector has the long text again

#### Scenario: Someone changes the source while mine is too long
- **WHEN** Anna has a text that is too long in the source editor and Stefan changes the source
- **THEN** Anna's editor keeps her text, and Discard shows Stefan's source

## MODIFIED Requirements

### Requirement: Typed text is never lost
Text of up to 50,000 characters typed into the source editor or the inspector's source box SHALL reach
the board whatever comes next, also when it comes before the pause after the last key is over. A copy of
the diagram SHALL have the source as typed. For a longer text see "A source that is too long".

#### Scenario: Save while editing
- **WHEN** the user types in the source editor and at once presses Ctrl+S
- **THEN** the file has the diagram with all that was typed

#### Scenario: Copy while editing
- **WHEN** the user types in the source editor and at once copies the diagram from the More menu
- **THEN** a pasted copy has all that was typed, and the editor is still open

#### Scenario: Move the diagram while editing
- **WHEN** the user types in the source editor and at once drags the diagram
- **THEN** the diagram moves and has all that was typed, and the editor is still open

#### Scenario: Close the page while editing
- **WHEN** the user types in the source editor and at once closes the page
- **THEN** the board that the browser kept, and in a room the board of the others, has all that was typed

#### Scenario: Leave the room while editing
- **WHEN** Anna types in the source editor in a room and at once goes to a new room
- **THEN** the board of the old room has all that she typed
