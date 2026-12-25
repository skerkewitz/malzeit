# keyboard-shortcuts Specification

## Purpose

Looking up which keys malzeit has and what they do, in one place that always agrees with the tooltips, the menus and what
the keys really do; and the rule for what Shift and Ctrl do to a step, to which the controls point.

## Requirements

### Requirement: Open the keyboard shortcuts
`?` SHALL open the keyboard shortcuts, a dialog with malzeit's keys, on every keyboard layout that can type it. Keyboard shortcuts in
the menu (see `page-layout`) SHALL open it too. Escape and Close SHALL close it and leave the board, the selection and the
tool as they were.

#### Scenario: Open it with the key
- **WHEN** a rectangle is selected and the user presses `?`, then Escape
- **THEN** the dialog opens and closes, and the rectangle is still there and selected

#### Scenario: Open it from the menu
- **WHEN** the user chooses Keyboard shortcuts in the menu
- **THEN** the keyboard shortcuts are open

#### Scenario: The overview in a small window
- **WHEN** the window is 600 pixels wide and 500 high and the keyboard shortcuts are open
- **THEN** Close is in the window, and the keys scroll

### Requirement: Where the question mark opens nothing
`?` SHALL NOT open the overview while the user writes (see "Keys go into a focused text field" in `page-layout`), edits a mind
map, drags something or has a dialog open, nor in Zen Mode or on the viewing page.

#### Scenario: A question mark in a note
- **WHEN** the user is writing in a note and types "Lunch?"
- **THEN** the note's text is "Lunch?" and no overview opens

#### Scenario: A question mark on a node of a mind map
- **WHEN** the mind map editor is open with a node selected and the user types `?`
- **THEN** the node is being named "?" and no overview opens

#### Scenario: A question mark in Zen Mode
- **WHEN** the user presses `?` in Zen Mode
- **THEN** no overview opens, and Zen Mode stays on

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

### Requirement: The held keys in the overview
The overview SHALL say what Shift, Ctrl, Alt and Space do while they are held, also what Shift and Ctrl do to a step, and that the hint bar shows
the keys of the present action while it goes on (see `key-hints`).

#### Scenario: Look up Alt
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that Alt with a drag on an empty spot selects with a lasso and at a corner of the selection scales it as a picture, that Alt with a click makes a corner of a polygon smooth or sharp, and that Space with a drag moves the view

#### Scenario: Look up Shift and Ctrl
- **WHEN** the user opens the keyboard shortcuts
- **THEN** it says that Shift takes larger steps in a control and with the arrow keys, and that Ctrl sets a width in steps of 0.1

### Requirement: Keys as on the user's keyboard
The overview, the menus and the tooltips SHALL write the same keys for the same command, with Command, Option and Shift as their
signs on macOS and as Ctrl, Alt and Shift elsewhere.

#### Scenario: The overview agrees with the menus
- **WHEN** the user compares the keyboard shortcuts with the menu, the More menu and the tooltips of the toolbar
- **THEN** each command has the same key in all of them

#### Scenario: On macOS
- **WHEN** the keyboard shortcuts are open on macOS
- **THEN** Group shows ⌘G and Ungroup ⌘⇧G

### Requirement: One meaning at one place
At one place, such as the board or the mind map editor, a key SHALL belong to one command only. While something is going on that
takes a key first, such as drawing a polygon or cropping, the key SHALL do what that says.

#### Scenario: No key twice
- **WHEN** all keys of one place are compared
- **THEN** no two commands have the same key

### Requirement: Shift and Ctrl change a step
Where the arrow keys, the wheel or a drag on a control change a value in steps, Shift SHALL take a larger step and never a finer one.
Where a control has fixed stops, Ctrl (Command on macOS) SHALL leave them for fine steps, as it places freely on the board (see
`layout`), also with Shift held; no other control SHALL have a finer step with Ctrl. How large the steps are is said with each control.

#### Scenario: Shift is the larger step everywhere
- **WHEN** the user presses the up arrow key with and without Shift on the width's track, in the exact width's field, on the brightness of the colour picker and with a rectangle selected on the board
- **THEN** each goes further with Shift than without
