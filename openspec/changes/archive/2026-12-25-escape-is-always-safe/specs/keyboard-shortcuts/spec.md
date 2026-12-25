# Spec Delta

## MODIFIED Requirements

### Requirement: What the overview lists
The overview SHALL list every key of the board, of writing with Markdown, of the mind map editor and of the Mermaid source editor,
each with a few words on what it does, sorted by where it works. A command with several keys SHALL show all of them. Keys inside a
control, such as the arrow keys in a menu, SHALL NOT be listed. For Escape it
SHALL say what to do when lost (see "Escape is always safe" in `giving-up`).

#### Scenario: Look up a key
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that `N` picks the note tool, that Ctrl+G groups, that Tab adds a sub-node in a mind map and that Ctrl+B makes text bold

#### Scenario: Two keys for one command
- **WHEN** the user looks for Redo in the keyboard shortcuts
- **THEN** it shows Ctrl+Y and Ctrl+Shift+Z

#### Scenario: Look up Escape
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says to press Esc until one is back
