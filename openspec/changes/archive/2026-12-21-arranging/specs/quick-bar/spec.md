# quick-bar Delta

## ADDED Requirements

### Requirement: Arranging in the More menu
Between editing and Export…, More SHALL hold Group (Ctrl+G) when the bar's objects are more than one
object or group, Ungroup (Ctrl+Shift+G) when they hold a group, Bring to front (PgUp), Bring forward
(Shift+PgUp), Send backward (Shift+PgDn), Send to back (PgDn) and Lock (Ctrl+Shift+L). See
`arranging` for what they do.

#### Scenario: Group from the menu
- **WHEN** two notes are selected and the user chooses Group in More, and then opens More again
- **THEN** the menu has Ungroup in place of Group

#### Scenario: Arrange from a pinned bar
- **WHEN** the quick bar of a rectangle is pinned, an ellipse drawn later is selected, and the user chooses Bring to front in the pinned bar's More
- **THEN** the rectangle is above the ellipse, and the ellipse is still selected

### Requirement: The quick bar of locked objects
For locked objects the quick bar SHALL hold only Unlock and More, and More only Copy, Duplicate,
Unlock (Ctrl+Shift+L) and Export….

#### Scenario: Locked objects in the menu
- **WHEN** a locked rectangle is selected and the user opens More
- **THEN** the menu shows Copy, Duplicate, Unlock and Export…, and choosing Unlock unlocks the rectangle

## MODIFIED Requirements

### Requirement: The More menu
More SHALL open a menu of actions on the bar's objects, each with its key (Command for Ctrl on
macOS): Copy (Ctrl+C), Cut (Ctrl+X) and Duplicate (Ctrl+D); Edit text (Enter) when the objects
are one shape, note or text, and Edit source for one Mermaid diagram; the arranging
items; Export… (Ctrl+Shift+E); and Delete (Delete) last. An item SHALL do what its key does, to the bar's objects also on a pinned
bar, and close the menu. Escape or a click elsewhere SHALL close it without doing anything.

#### Scenario: The items and their keys
- **WHEN** one rectangle is selected and the user opens More in its quick bar
- **THEN** the menu shows Copy Ctrl+C, Cut Ctrl+X, Duplicate Ctrl+D, Edit text Enter, Bring to front PgUp, Bring forward Shift+PgUp, Send backward Shift+PgDn, Send to back PgDn, Lock Ctrl+Shift+L, Export… Ctrl+Shift+E and Delete Delete, in that order

#### Scenario: Edit source in the menu
- **WHEN** one diagram is selected and the user opens More
- **THEN** the menu shows Edit source and not Edit text

#### Scenario: Copy from the menu
- **WHEN** a note is selected, the user chooses Copy in More and presses Ctrl+V
- **THEN** the board has two notes and the menu is closed

#### Scenario: Cut from the menu
- **WHEN** a note is selected and the user chooses Cut in More
- **THEN** the note is gone, and Ctrl+V brings a copy of it back

#### Scenario: Duplicate from a pinned bar
- **WHEN** the quick bar of a rectangle is pinned, an ellipse is selected, and the user chooses Duplicate in the pinned bar's More
- **THEN** the board has a copy of the rectangle and no copy of the ellipse

#### Scenario: Edit text from the menu
- **WHEN** one rectangle is selected and the user chooses Edit text in More and types "a"
- **THEN** the rectangle's text is "a"

#### Scenario: Export from the menu
- **WHEN** a rectangle is selected and the user chooses Export… in More
- **THEN** the export dialog opens for the selection

#### Scenario: Close the menu
- **WHEN** a rectangle is selected, its More menu is open and the user presses Escape
- **THEN** the menu closes, the rectangle is still selected and on the board

#### Scenario: Edit text for a note
- **WHEN** one note is selected and the user opens More and chooses Edit text and types "s"
- **THEN** the note is open for writing and its text ends in "s"
