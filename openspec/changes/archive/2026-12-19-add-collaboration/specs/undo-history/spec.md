# Spec Delta

## MODIFIED Requirements

### Requirement: History lasts for the page visit
The history SHALL last until the page is reloaded or closed, until a board is opened from a
file outside a room, or until the user shares a board, joins a room or leaves one.

#### Scenario: Reload
- **WHEN** the user reloads the page
- **THEN** there is nothing to undo

#### Scenario: Open a file
- **WHEN** the user draws a stroke and then opens a file
- **THEN** there is nothing to undo, and the stroke cannot come back with Ctrl+Z

#### Scenario: Join a room
- **WHEN** the user draws a stroke on their own board and then joins a room
- **THEN** there is nothing to undo

## ADDED Requirements

### Requirement: Undo in a room
In a room, undo and redo SHALL take back and do again only the user's own changes, whoever
made the objects they touched: a colleague's stroke the user erased comes back, a colleague's
note the user moved goes back to where it was before. Changes by others SHALL NOT end what the
user can redo.

#### Scenario: Only my own stroke
- **WHEN** Anna draws a stroke, then Stefan draws a rectangle, and Anna undoes
- **THEN** Anna's stroke is gone on both boards and Stefan's rectangle stays

#### Scenario: Undo erasing a colleague's stroke
- **WHEN** Stefan draws a stroke, Anna erases it and Anna undoes
- **THEN** the stroke is back on both boards

#### Scenario: Others do not end my redo
- **WHEN** Anna draws a stroke and undoes it, Stefan draws a rectangle, and Anna redoes
- **THEN** Anna's stroke is back and the rectangle stays

### Requirement: Undo over others' changes
In a room, undo SHALL put back only the properties and objects the user's change changed, and
redo only what the undo took away, leaving what others have changed since. For an object that
someone else has deleted since, the step SHALL do nothing.

#### Scenario: Undo a move after a colleague's change
- **WHEN** Anna moves Stefan's note to the right, Stefan then makes it blue, and Anna undoes
- **THEN** the note is back where it was before Anna's move and stays blue

#### Scenario: The object is gone
- **WHEN** Anna moves a note, Stefan then erases it, and Anna undoes
- **THEN** the note stays gone and nothing else changes

### Requirement: Undo opening a file in a room
Opening a file in a room SHALL be one change of the user who opened it, and undoing it SHALL
bring back the room's board as it was before, for everyone.

#### Scenario: Undo the replaced board
- **WHEN** Anna opens a file in a room that had a stroke, agrees, and undoes
- **THEN** both boards have the stroke again and none of the file's objects
