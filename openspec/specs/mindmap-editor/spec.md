# mindmap-editor Specification

## Purpose

Changing a mind map on the board, node by node, as fast as one thinks: the source of the Mermaid
diagram stays the truth, and nobody has to count its indentation.

## Requirements

### Requirement: Open the mind map editor
The mind map editor SHALL open on a double-click on a mind map, on Enter with only it selected, on inserting one, and from the quick
bar (see `quick-bar`). It SHALL work on the board itself: the map stays where it is, and the rest of
the page stays usable. A double-click on a node SHALL open it with that node selected, anything else
with the root selected. A locked mind map SHALL NOT open. For a mind map whose source has an error,
the source editor SHALL open instead.

#### Scenario: A mind map with an error
- **WHEN** a mind map's source cannot be drawn and the user double-clicks it
- **THEN** the source editor opens and shows the error

### Requirement: Close the mind map editor
Escape with a node selected, Done, a click on the board outside the map and picking a tool SHALL
close the mind map editor. After Escape and Done the map SHALL still be selected.

#### Scenario: Open on a node and close
- **WHEN** the user double-clicks the node "Travel" and presses Escape
- **THEN** the editor opened with "Travel" selected, and after Escape it is closed and the mind map is selected

#### Scenario: Click the empty board
- **WHEN** the mind map editor is open and the user clicks the board outside the map
- **THEN** the editor closes and nothing is selected

### Requirement: Select a node
Exactly one node SHALL be selected while the editor is open, with a frame around it. A click on a
node SHALL select it, and an arrow key the nearest node in that direction, if there is one.

#### Scenario: Arrow keys
- **WHEN** the root is selected, "Food" is to its right, and the user presses the right arrow key
- **THEN** "Food" is selected

### Requirement: Add nodes
Tab and the plus button at the selected node SHALL add a sub-node after its last one. Enter SHALL
add a sibling right after the selected node and its branch, on the root a sub-node. The new node
SHALL be selected and open for naming, and take the shape of the sibling before it, or the
underlined shape when it has none. Keys typed before the new node is drawn SHALL go into its name.

#### Scenario: Add a sub-node
- **WHEN** "Travel" is selected and the user presses Tab, types "Train" and presses Enter
- **THEN** "Train" is a sub-node of "Travel" and is selected

#### Scenario: Add a sibling
- **WHEN** "Food", which has the sub-node "Lunch", is selected and the user presses Enter, types "Travel" and presses Enter
- **THEN** "Travel" is a sibling right after "Food", and "Lunch" is still below "Food"

#### Scenario: Add with the plus button
- **WHEN** the user clicks the plus button at the root, types "Money" and presses Enter
- **THEN** "Money" is a new main branch

#### Scenario: A sibling takes the shape
- **WHEN** "Food" is a cloud and selected, and the user presses Enter and types "Travel"
- **THEN** "Travel" is a cloud

### Requirement: Name a node
Typing with a node selected SHALL replace its name; F2 and a double-click on it SHALL open the name
as it is. The map SHALL follow while the user types. Enter, Escape and a press elsewhere SHALL
keep the name as typed, and Tab SHALL keep it and add a sub-node. An empty name SHALL bring back the old one, and take a
new node away again.

#### Scenario: Type over a name
- **WHEN** "Food" is selected and the user types "Meals" and presses Enter
- **THEN** the node is called "Meals" and keeps its sub-nodes

#### Scenario: Tab goes on
- **WHEN** the user presses Tab, types "Travel", presses Tab, types "Train" and presses Enter
- **THEN** "Train" is a sub-node of "Travel"

#### Scenario: Escape keeps a name
- **WHEN** "Food" is selected and the user types "Meals" and presses Escape
- **THEN** the node is called "Meals" and is selected, and the mind map editor is still open

#### Scenario: Take back a new node
- **WHEN** the user presses Tab and then Escape without typing
- **THEN** no node was added, and the node that was selected before is selected

### Requirement: Any text as a name
Any text SHALL be possible, also characters
that mean something in Mermaid's syntax, and renaming SHALL keep the node's shape and branch. Except
for the marks of "Markdown in a name" and the backslashes of "Marks that stay plain signs", every
sign SHALL show as typed, those of Markdown's headings, lists, links and strike-through included.

#### Scenario: Brackets in a name
- **WHEN** the user names a node `Food (all) [new]`
- **THEN** the node shows exactly that text, in the shape it had

#### Scenario: Names that only look like Markdown
- **WHEN** the user names nodes `2*3*4`, `snake_case_x`, `- dash` and `1. one`
- **THEN** each node shows exactly that text, without formatting

### Requirement: Remove a node
Delete and Backspace SHALL remove the selected node with its branch and select a sibling, or the
parent when there is none. The root SHALL stay.

#### Scenario: Remove a branch
- **WHEN** "Travel", which has the sub-node "Train", is selected and the user presses Delete
- **THEN** both are gone and the mind map is still on the board

#### Scenario: Delete on the root
- **WHEN** the root is selected and the user presses Delete
- **THEN** nothing changes

### Requirement: Move and order nodes
Dragging a node onto another SHALL move it with its branch to the end of that node's sub-nodes.
While dragging, the node it would go to SHALL be marked. Dropping it on the empty board, on itself or
inside its own branch SHALL change nothing, and the root cannot be moved. Alt+Up and Alt+Down SHALL
swap the selected node, with its branch, with the sibling before or after it.

#### Scenario: Drag onto another node
- **WHEN** the user drags "Train" from "Travel" onto "Food"
- **THEN** "Train" is the last sub-node of "Food" and is selected

#### Scenario: Drop into its own branch
- **WHEN** the user drags "Travel" onto its own sub-node "Train"
- **THEN** the mind map does not change

#### Scenario: Move up
- **WHEN** "Travel" follows its sibling "Food" and the user presses Alt+Up with "Travel" selected
- **THEN** "Travel" with its branch comes before "Food"

### Requirement: Shapes of nodes
The selected node, the root included, SHALL be able to take each of the shapes underlined, box,
rounded box, circle, hexagon, cloud and bang (where they are chosen is in `quick-bar`), and SHALL
keep its text and its branch.

#### Scenario: Make a node a cloud
- **WHEN** "Food" is selected and the user picks the cloud
- **THEN** "Food" is drawn as a cloud, and its source line is written the way Mermaid writes clouds

### Requirement: The source stays the truth
Every action SHALL change only the lines of the source it is about: comments, icons, classes,
settings and the lines of other nodes SHALL stay as they were written. The drawing SHALL stay the
one Mermaid makes from the source, and the root SHALL stay at its place on the board when the map
grows or shrinks.

#### Scenario: A comment stays
- **WHEN** the source has a comment between two nodes and the user renames, adds and moves other nodes
- **THEN** the comment is still in the source

#### Scenario: The root stays in place
- **WHEN** the user adds a sub-node on the left side, so that the map grows to the left
- **THEN** the root is still at the same place on the board

### Requirement: Others change the map
While no name is being typed, the mind map editor SHALL show changes of the source that come from
elsewhere, such as someone else in the room, the inspector or undo, and stay open with a node
selected. When the map is deleted, or its source is no longer a mind map, the editor SHALL close.

#### Scenario: A colleague adds a node
- **WHEN** Anna and Stefan are in a room, Stefan has the mind map editor open, and Anna adds the node "Hotel" to the same map
- **THEN** Stefan sees "Hotel", can select it, and his editor is still open

#### Scenario: A colleague deletes the map
- **WHEN** Stefan has the mind map editor open and Anna deletes the map
- **THEN** Stefan's editor closes

### Requirement: Markdown in a name
In a name, text between two stars or two underscores on each side SHALL show bold, between one on
each side italic, between three stars on each side both, and between backticks as code. The source
SHALL keep these marks as typed. Code that holds brackets, quotes, `<`, `>` or other signs Mermaid
cannot take inside code SHALL show as typed, with its backticks.

#### Scenario: Bold and italic in a name
- **WHEN** the user names a node `**Food** and _drink_`
- **THEN** the node shows "Food and drink" with "Food" bold and "drink" italic, and the source holds `**Food** and _drink_`

#### Scenario: Code in a name
- **WHEN** the user names one node `` `npm ci` `` and another `` `f(x)` ``
- **THEN** the first shows "npm ci" as code, and the second shows its backticks and brackets as typed

### Requirement: Marks that stay plain signs
A mark in a name SHALL count only at the edge of a word: no letter or digit right before the opening
one or right after the closing one, and no space on its inner side. A backslash right before a star,
an underscore or a backtick SHALL make it a plain sign and SHALL NOT show itself.

#### Scenario: A star that stays a star
- **WHEN** the user names a node `\*new\*`
- **THEN** the node shows "*new*" with plain stars

### Requirement: Open a name with its marks
A name SHALL open with its marks. A star, an underscore or a backtick that shows as a plain sign
SHALL open with a backslash where it would otherwise format, and without one elsewhere. Confirming
the name SHALL keep how the node looks, also for names saved before Markdown counted.

#### Scenario: Open a bold name
- **WHEN** a node's source is `**Food**` and the user presses F2, adds " now" and presses Enter
- **THEN** the field opened with `**Food**`, and the node shows "Food now" with "Food" still bold

#### Scenario: A name saved with stars
- **WHEN** a map saved by an older version shows a node as "**d**" with its stars, and the user presses F2, adds "!" and presses Enter
- **THEN** the field opened with `\*\*d\*\*`, and the node shows "**d**!" with its stars

### Requirement: What a renamed node keeps
A name SHALL open with the signs Mermaid draws, also those written by name or number, and with a line break as a blank.
Changing the name SHALL leave what the user did not touch as it was written in the source: line breaks, signs written by
name or number, tags and quotes. A name typed over the old one SHALL be a new one.

#### Scenario: Signs written by name
- **WHEN** a node is written `x #copy; y &mdash; z` and the user presses F2, adds "!" and presses Enter
- **THEN** the field opened with "x © y — z", the node shows "x © y — z!", and the source holds `x #copy; y &mdash; z!`

#### Scenario: A name on two lines
- **WHEN** a node is written `[one<br>two]` and the user presses F2, adds " three" and presses Enter
- **THEN** the field opened with "one two", and the source holds `[one<br>two three]`

### Requirement: A mind map without room
A change that would make the source of a mind map longer than its limit (see `mermaid-diagrams`, "A source that is too
long") SHALL NOT be made, and a message SHALL say why, also for the colours in the inspector. A name being written SHALL stay
in the field, and the map SHALL keep the last one that fits.

#### Scenario: No room for another node
- **WHEN** the source of a mind map has 49,997 characters, the user presses Tab, and then adds "1234" to the name "Food"
- **THEN** no node is added, the node is called "Food123", and a message each time names the length and the limit
