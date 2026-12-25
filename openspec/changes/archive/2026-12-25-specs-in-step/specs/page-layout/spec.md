# Spec Delta

## MODIFIED Requirements

### Requirement: Tooltips
Every control of the toolbar, the active tool's row, the menu and name at the top left, the
bottom left controls, the quick bar with its popovers, and every button of the inspector SHALL
have a tooltip with its name and, when it has a key, the key in a badge beside the name. Where
the current setting of a tool or a choice matters, a second, smaller line SHALL show it. Which
controls need none is in "Controls without a tooltip". No control SHALL use the
browser's own tooltip.

#### Scenario: Name and key
- **WHEN** the pointer rests on the eraser's button
- **THEN** its tooltip shows "Eraser" and the key E

#### Scenario: A control that cannot be used
- **WHEN** there is nothing to undo and the pointer rests on the undo button
- **THEN** its tooltip shows "Undo" and the key Ctrl+Z (Command on macOS)

#### Scenario: The setting in the second line
- **WHEN** the pen draws in red and the pointer rests on its button
- **THEN** the tooltip shows "Pen", the key P, and below them "Red, width 3"

#### Scenario: No native tooltips
- **WHEN** any tool is active or a rectangle is selected
- **THEN** no control on the page has a tooltip of the browser's

## ADDED Requirements

### Requirement: Controls without a tooltip
A button that bears its name and has nothing more to tell, such as a diagram type, Add grid or Custom…, MAY have no
tooltip. An item of an open menu that shows its name and key itself SHALL have none, and one that is only an icon SHALL
have one.

#### Scenario: A name or an icon in a menu
- **WHEN** the menu at an arrow's end is open and the pointer rests on the cloud, and then on Same again
- **THEN** the cloud has the tooltip "Cloud", and Same again has none
