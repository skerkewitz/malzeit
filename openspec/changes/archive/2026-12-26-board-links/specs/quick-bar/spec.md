# Spec Delta

## MODIFIED Requirements

### Requirement: The More menu
More SHALL open a menu of actions on the bar's objects with their keys (Command for Ctrl on
macOS): Copy (Ctrl+C), Cut (Ctrl+X), Duplicate (Ctrl+D); Edit text (Enter) for one shape, note, text
or connector, and Edit text at start and end for a connector, Edit source for one Mermaid diagram,
Rename for an outer frame; the arranging items; Export… (Ctrl+Shift+E); and Delete (Delete) last. An item
SHALL act on the bar's objects, also a pinned bar's. Escape or a click elsewhere SHALL only close it.

#### Scenario: The items and their keys
- **WHEN** one rectangle is selected and the user opens More in its quick bar
- **THEN** the menu shows Copy Ctrl+C, Cut Ctrl+X, Duplicate Ctrl+D, Copy style Ctrl+Shift+C, Copy link, Edit text Enter, Rotate right Shift+R, Rotate left Shift+L, Scale…, Bring to front PgUp, Bring forward Shift+PgUp, Send backward Shift+PgDn, Send to back PgDn, Lock Ctrl+Shift+L, Convert to Mermaid, Export… Ctrl+Shift+E and Delete Delete, in that order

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

#### Scenario: The items of a frame
- **WHEN** one frame is selected and the user opens More
- **THEN** the menu shows Rename Enter and Remove frame Ctrl+Shift+G, and neither Edit text nor Group

#### Scenario: Edit the texts of an arrow from the menu
- **WHEN** one arrow is selected, and the user chooses Edit text at start in More and types "1"
- **THEN** the arrow shows "1" at its start, and More also has Edit text Enter and Edit text at end

#### Scenario: The items of an inner frame
- **WHEN** one frame that is in another one is selected and the user opens More
- **THEN** the menu shows Remove frame Ctrl+Shift+G and no Rename

### Requirement: The quick bar of locked objects
For locked objects the quick bar SHALL hold only Unlock and More, and More only Copy, Duplicate,
Copy style where they have one, Copy link for one object, Unlock (Ctrl+Shift+L), Convert to Mermaid where there is something to convert, and Export….

#### Scenario: Locked objects in the menu
- **WHEN** a locked rectangle is selected and the user opens More
- **THEN** the menu shows Copy, Duplicate, Copy style, Copy link, Unlock, Convert to Mermaid and Export…, and choosing Unlock unlocks the rectangle

## ADDED Requirements

### Requirement: Copy link in the More menu
As the last of the clipboard actions, More SHALL hold Copy link, without a key, when the bar has one object, also a locked one. It SHALL copy
what Copy link in the inspector does (see "Copy a link to an object" in `inspector`).

#### Scenario: Copy link from the menu
- **WHEN** a rectangle with the text "API" is selected and the user chooses Copy link in More
- **THEN** the clipboard holds a link to it with the text "API"

#### Scenario: No link to several objects
- **WHEN** two rectangles are selected and the user opens More
- **THEN** the menu has no Copy link
