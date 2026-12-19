# undo-history Specification

## Purpose

Taking back the last changes to the board and doing them again, so that no slip of the hand
and no erasing is final.

## Requirements

### Requirement: What counts as one change
Each of these SHALL be one change that can be undone: adding a stroke, shape, text or note;
changing a text; removing a text by emptying it; changing a note's text or colour, from
opening the note to finishing it; one drag of the eraser, with all objects it removed; moving
or resizing the selection, or one end of a line or arrow; deleting or cutting the selection;
one paste; restyling the selection. Ends that follow or stop sticking belong to the change
that moved them.

#### Scenario: Undo an eraser drag
- **WHEN** the user removes three strokes in one eraser drag and then undoes
- **THEN** all three strokes are back

#### Scenario: Undo a note change
- **WHEN** the user opens a yellow note "one", changes it to "two" and blue, finishes, and undoes
- **THEN** the note is yellow and says "one" again

#### Scenario: Undo moving a connected note
- **WHEN** an arrow is stuck to a note, the user moves the note and undoes
- **THEN** the note and the arrow's end are back where they were, in one step

### Requirement: Undo and redo
Ctrl+Z SHALL undo the last change. Ctrl+Y and Ctrl+Shift+Z SHALL redo the last change that was
undone. On macOS the Command key SHALL work in place of Ctrl. The toolbar SHALL have an undo and
a redo button, which are disabled when there is nothing to undo or redo.

#### Scenario: Undo a rectangle
- **WHEN** the user draws a rectangle and presses Ctrl+Z
- **THEN** the rectangle is gone, and Ctrl+Y brings it back

#### Scenario: Nothing to undo
- **WHEN** the page has just loaded
- **THEN** the undo and redo buttons are disabled

### Requirement: A new change ends redo
After an undo, any new change SHALL clear the changes that could be redone.

#### Scenario: Draw after undo
- **WHEN** the user draws A, undoes it, then draws B
- **THEN** redo does nothing and A does not come back

### Requirement: Undo leaves the view alone
Undo and redo SHALL NOT pan or zoom the view.

#### Scenario: Undo after panning
- **WHEN** the user draws a stroke, pans away and undoes
- **THEN** the view stays where the user panned to

### Requirement: History lasts for the page visit
The history SHALL last until the page is reloaded or closed, or until a board is opened from a
file.

#### Scenario: Reload
- **WHEN** the user reloads the page
- **THEN** there is nothing to undo

#### Scenario: Open a file
- **WHEN** the user draws a stroke and then opens a file
- **THEN** there is nothing to undo, and the stroke cannot come back with Ctrl+Z

### Requirement: Diagram changes in the history
Adding a Mermaid diagram SHALL be one change that can be undone, and so SHALL one editing
session of its source: from the first change in the inspector or the source editor until the
text box is left or the editor is closed, however often the diagram was redrawn in between.

#### Scenario: Undo a source edit
- **WHEN** the user opens the source editor on a diagram "A --> B", adds two lines, closes the editor and undoes
- **THEN** the diagram shows "A --> B" again, in one step

#### Scenario: Undo inserting
- **WHEN** the user presses `M`, closes the editor and undoes
- **THEN** the diagram is gone
