## ADDED Requirements

### Requirement: Suggestions while typing
While the user types a keyword, an arrow or a name used in the diagram, the source editor SHALL list what begins
with the typed letters, each entry with a short explanation. No list SHALL open in labels, texts and comments,
after a space, or once the word is whole. The first entry SHALL be marked, except where names of the diagram are
offered, as the word may become a new name.

#### Scenario: Finish a keyword
- **WHEN** the user types `sub` on a new line of a flowchart and presses Enter
- **THEN** the list shows `subgraph` with its explanation, marked, and Enter puts it in place of `sub`

#### Scenario: A name used in the diagram
- **WHEN** a flowchart has a box `Alpha` and the user types `Beta --> Al`
- **THEN** the list offers `Alpha` without marking it: Tab takes it, and Enter begins a new line behind `Al`

#### Scenario: Inside a label
- **WHEN** the user types `A[sub st]` in a flowchart
- **THEN** no list opens for the words in the brackets

#### Scenario: After a space
- **WHEN** the user types `A --> ` in a flowchart, with a space at the end
- **THEN** no list is open

### Requirement: Take or leave a suggestion
The up and down arrows SHALL move the mark. Enter SHALL take the marked entry, Tab the marked or else the
first one, and a click the one clicked. Escape SHALL close the list and leave the editor open. A taken entry SHALL
belong to the same edit as the typing, and the undo of the text box SHALL take it back.

#### Scenario: Choose with the arrows
- **WHEN** the list shows `subgraph` and `style` and the user presses the down arrow and Tab
- **THEN** `style` is in the source

#### Scenario: Close the list alone
- **WHEN** the list is open and the user presses Escape twice
- **THEN** the first press closes the list and the second one the editor

#### Scenario: Click a suggestion
- **WHEN** the user clicks an entry of the list
- **THEN** it is in the source, and the next keys go on behind it

#### Scenario: Undo a suggestion
- **WHEN** the user takes `subgraph` for a typed `sub` and presses Ctrl+Z in the editor
- **THEN** the source has `sub` again

### Requirement: Ask for suggestions
Ctrl+Space and the button Suggest SHALL list everything that can stand at the cursor, the first entry marked.
Behind the name of a flowchart's box that SHALL include the brackets for its shapes. Where nothing is known, the
editor SHALL say so.

#### Scenario: Brackets for a box
- **WHEN** the cursor stands behind the box `Bus` of a flowchart and the user presses Ctrl+Space
- **THEN** the list offers `Bus[Bus]`, `Bus(Bus)`, `Bus{Bus}` and the other shapes, each with its name

#### Scenario: Ask with the button
- **WHEN** the cursor is on a new line of a flowchart and the user clicks Suggest
- **THEN** the list offers the keywords that begin a line and the names used in the diagram

#### Scenario: Nothing to suggest
- **WHEN** the cursor is in a label and the user presses Ctrl+Space
- **THEN** "No suggestions here" shows until the next key

### Requirement: Examples for an empty source
In an empty source the editor SHALL list diagram types, found by their keyword or their name. Taking one SHALL
put a small example of that type into the source. When the source goes on below its first line, only the
first line of the example SHALL be put in.

#### Scenario: Empty the source
- **WHEN** the user deletes the whole source, types `pi` and presses Enter
- **THEN** the list shows the types when the source is empty, then the pie chart alone, and the source is an example of a pie chart

### Requirement: The place of the suggestions
The list SHALL open below the word it is for, or above it when there is more room, and SHALL lie inside the
window. It SHALL close when the cursor moves elsewhere or the text box loses the focus.

#### Scenario: At the edge of the window
- **WHEN** the editor is at the lower right corner of the window and the user asks for suggestions
- **THEN** the whole list is inside the window and does not cover the cursor's line

#### Scenario: In a wrapped line
- **WHEN** the user types in the last row of a line that wraps
- **THEN** the list opens at the typed word in that row

### Requirement: Suggestions for screen readers
The list SHALL be a listbox that the text box refers to, with the marked entry as its active one. The number of
entries SHALL be announced when the list opens.

#### Scenario: Heard by a screen reader
- **WHEN** the list opens with two entries
- **THEN** "2 suggestions" is announced with the key that takes one, and the text box points to the marked entry
